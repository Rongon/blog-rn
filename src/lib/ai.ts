import { fetch as expoFetch } from 'expo/fetch';
import { create } from 'zustand';
import { API_BASE } from './api';
import { LineSplitter, SseParser, Utf8StreamDecoder } from './sse';

/** 单条消息字数上限，对应 Web / Flutter 的 AI_MAX_MESSAGE_LENGTH。 */
export const AI_MAX_MESSAGE_LENGTH = 2000;
/** 每次请求最多携带的历史消息条数，对应 Web / Flutter 的 AI_HISTORY_LIMIT。 */
export const AI_HISTORY_LIMIT = 10;

export type AiRole = 'user' | 'assistant';

export interface AiChatMessage {
  role: AiRole;
  content: string;
}

/** AI 请求失败时给 UI 的错误：code 对齐 Web 错误码，message 可直接展示。 */
export class AiChatException extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'AiChatException';
    this.code = code;
  }
}

function streamErrorMessage(error: unknown): string {
  if (typeof error === 'string' && error) return error;
  if (typeof error === 'object' && error !== null) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message) return message;
  }
  return 'AI 回答出错了，稍后再试。';
}

function* parseBlockDeltas(block: string): Generator<string> {
  let decoded: unknown;
  try {
    decoded = JSON.parse(block);
  } catch {
    return;
  }
  if (typeof decoded !== 'object' || decoded === null || Array.isArray(decoded)) return;
  const record = decoded as Record<string, unknown>;
  if (record.error !== undefined && record.error !== null) {
    throw new AiChatException('UPSTREAM', streamErrorMessage(record.error));
  }
  const choices = record.choices;
  if (!Array.isArray(choices)) return;
  for (const choice of choices) {
    if (typeof choice !== 'object' || choice === null) continue;
    const delta = (choice as Record<string, unknown>).delta;
    if (typeof delta !== 'object' || delta === null) continue;
    const content = (delta as Record<string, unknown>).content;
    if (typeof content === 'string' && content) yield content;
  }
}

function errorFromStatus(status: number, raw: string): AiChatException {
  let code: string | null = null;
  let message: string | null = null;
  try {
    const decoded: unknown = JSON.parse(raw);
    if (typeof decoded === 'object' && decoded !== null) {
      const error = (decoded as Record<string, unknown>).error;
      if (typeof error === 'object' && error !== null) {
        const e = error as Record<string, unknown>;
        if (typeof e.code === 'string') code = e.code;
        if (typeof e.message === 'string') message = e.message;
      } else if (typeof error === 'string') {
        message = error;
      }
    }
  } catch {
    // 非 JSON 错误体：按状态码兜底
  }
  if (status === 429 && (!code || code === 'UNKNOWN')) code = 'RATE_LIMITED';
  return new AiChatException(
    code ?? 'UPSTREAM',
    message || '请求失败了，稍后重试。',
  );
}

const CONNECT_TIMEOUT_MS = 15000;
const IDLE_TIMEOUT_MS = 40000;

/**
 * 调 `POST /api/ai/chat` 并解析 SSE 增量，协议与 Web / Flutter 一致。
 * 不附带登录态；用 expo/fetch 拿到可读流（原生端全局 fetch 不支持流式 body）。
 */
export async function* streamChat(
  messages: AiChatMessage[],
  signal: AbortSignal,
): AsyncGenerator<string> {
  if (signal.aborted) throw new AiChatException('ABORTED', '已停止生成。');
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal.addEventListener('abort', onAbort);

  let response: Awaited<ReturnType<typeof expoFetch>>;
  const connectTimer = setTimeout(() => {
    controller.abort();
  }, CONNECT_TIMEOUT_MS);
  try {
    response = await expoFetch(`${API_BASE}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
      signal: controller.signal,
    });
  } catch {
    clearTimeout(connectTimer);
    signal.removeEventListener('abort', onAbort);
    if (signal.aborted) throw new AiChatException('ABORTED', '已停止生成。');
    throw new AiChatException('NETWORK', '网络开小差了，稍后再试。');
  }
  clearTimeout(connectTimer);

  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  try {
    if (response.status < 200 || response.status >= 300) {
      let raw = '';
      try {
        raw = await response.text();
      } catch {
        raw = '';
      }
      throw errorFromStatus(response.status, raw);
    }
    if (!response.body) {
      throw new AiChatException('UPSTREAM', 'AI 没有给出回答，稍后再试。');
    }
    reader = response.body.getReader();
    const decoder = new Utf8StreamDecoder();
    const splitter = new LineSplitter();
    const parser = new SseParser();

    const handleLine = function* (line: string): Generator<string, boolean> {
      for (const block of parser.addLine(line)) {
        if (block === '[DONE]') return true;
        yield* parseBlockDeltas(block);
      }
      return false;
    };

    for (;;) {
      let idleTimer: ReturnType<typeof setTimeout> | null = null;
      let result: ReadableStreamReadResult<Uint8Array>;
      try {
        result = await Promise.race([
          reader.read(),
          new Promise<never>((_, reject) => {
            idleTimer = setTimeout(() => {
              controller.abort();
              reject(new AiChatException('UPSTREAM', '连接中断了，稍后再试。'));
            }, IDLE_TIMEOUT_MS);
          }),
        ]);
      } finally {
        if (idleTimer) clearTimeout(idleTimer);
      }
      if (result.done) break;
      if (result.value) {
        const text = decoder.push(result.value);
        for (const line of splitter.push(text)) {
          if (yield* handleLine(line)) return;
        }
      }
    }

    const tail = decoder.finish();
    if (tail) {
      for (const line of splitter.push(tail)) {
        if (yield* handleLine(line)) return;
      }
    }
    for (const line of splitter.finish()) {
      if (yield* handleLine(line)) return;
    }
    for (const block of parser.finish()) {
      if (block === '[DONE]') return;
      yield* parseBlockDeltas(block);
    }
  } catch (error) {
    if (error instanceof AiChatException) throw error;
    if (signal.aborted) throw new AiChatException('ABORTED', '已停止生成。');
    throw new AiChatException('UPSTREAM', '连接中断了，稍后再试。');
  } finally {
    signal.removeEventListener('abort', onAbort);
    if (reader) {
      try {
        await reader.cancel();
      } catch {
        // 流已经结束/出错时 cancel 可能 reject，忽略
      }
    }
  }
}

export interface AiChatState {
  messages: AiChatMessage[];
  streaming: boolean;
  error: string | null;
}

interface AiChatStore extends AiChatState {
  send: (raw: string) => boolean;
  stop: () => void;
  clear: () => void;
}

let generation = 0;
let abortController: AbortController | null = null;

/**
 * 一次 AI 对话会话（仅内存，不落盘）。退出页面再进来会话还在，App 重启则清空。
 * 同一时刻只允许一个流；停止、清空都会让 generation 自增，旧流迟到回调全部忽略。
 */
export const useAiChatStore = create<AiChatStore>((set, get) => ({
  messages: [],
  streaming: false,
  error: null,

  send: (raw) => {
    const state = get();
    if (state.streaming) return false;
    const content = raw.trim();
    if (!content) return false;
    if (content.length > AI_MAX_MESSAGE_LENGTH) {
      set({ error: `单条消息最多 ${AI_MAX_MESSAGE_LENGTH} 个字。` });
      return false;
    }
    const history = state.messages.filter((m) => m.content.trim().length > 0);
    const nextMessages: AiChatMessage[] = [...history, { role: 'user', content }];
    const outgoing =
      nextMessages.length > AI_HISTORY_LIMIT
        ? nextMessages.slice(nextMessages.length - AI_HISTORY_LIMIT)
        : nextMessages;

    const currentGeneration = ++generation;
    const controller = new AbortController();
    abortController = controller;
    set({
      messages: [...nextMessages, { role: 'assistant', content: '' }],
      streaming: true,
      error: null,
    });

    void (async () => {
      try {
        for await (const delta of streamChat(outgoing, controller.signal)) {
          if (currentGeneration !== generation || !delta) continue;
          const messages = get().messages.slice();
          if (!messages.length) continue;
          const index = messages.length - 1;
          messages[index] = {
            ...messages[index],
            content: messages[index].content + delta,
          };
          set({ messages, streaming: true });
        }
        if (currentGeneration !== generation) return;
        finishDone();
      } catch (error) {
        if (currentGeneration !== generation) return;
        handleError(error);
      }
    })();

    function finishDone() {
      if (abortController === controller) abortController = null;
      const messages = get().messages;
      const last = messages.length ? messages[messages.length - 1] : null;
      if (!last || last.role !== 'assistant' || last.content.trim() === '') {
        const kept =
          last && last.role === 'assistant' && last.content.trim() === ''
            ? messages.slice(0, -1)
            : messages;
        set({
          messages: kept,
          streaming: false,
          error: 'AI 没有给出回答，稍后再试。',
        });
        return;
      }
      set({ messages, streaming: false, error: null });
    }

    function handleError(error: unknown) {
      if (abortController === controller) abortController = null;
      const messages = get().messages;
      const last = messages.length ? messages[messages.length - 1] : null;
      const trailingEmpty =
        !!last && last.role === 'assistant' && last.content === '';
      const kept = trailingEmpty ? messages.slice(0, -1) : messages;
      const message =
        error instanceof AiChatException && error.message
          ? error.message
          : '出了点问题，稍后再试。';
      set({ messages: kept, streaming: false, error: message });
    }

    return true;
  },

  stop: () => {
    if (!get().streaming) return;
    generation++;
    const controller = abortController;
    abortController = null;
    controller?.abort();
    const messages = get().messages;
    const last = messages.length ? messages[messages.length - 1] : null;
    const updated =
      last && last.role === 'assistant' && last.content === ''
        ? messages.slice(0, -1)
        : messages;
    set({ messages: updated, streaming: false, error: null });
  },

  clear: () => {
    generation++;
    const controller = abortController;
    abortController = null;
    controller?.abort();
    set({ messages: [], streaming: false, error: null });
  },
}));

export function resetAiChatForTests(): void {
  useAiChatStore.getState().clear();
}
