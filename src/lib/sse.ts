/**
 * Server-Sent Events 的最小解析器：只关心 `data:` 字段。
 * 与 Flutter `data/sse_parser.dart` 同一套规则：
 * 一条事件可以有多行 data（用换行拼接），空行才派发；`:` 开头是注释，其余字段忽略。
 */
export class SseParser {
  private data = '';
  private hasData = false;

  /** 喂入一行（不含换行符），返回这一行之后完整派发的事件数据。 */
  addLine(line: string): string[] {
    if (line === '') return this.dispatch();
    if (line.startsWith(':')) return [];
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    if (field !== 'data') return [];
    let value = colon === -1 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (this.hasData) this.data += '\n';
    this.data += value;
    this.hasData = true;
    return [];
  }

  /** 流结束时补派发最后一个没有以空行收尾的事件。 */
  finish(): string[] {
    return this.dispatch();
  }

  private dispatch(): string[] {
    if (!this.hasData) return [];
    const data = this.data;
    this.data = '';
    this.hasData = false;
    return [data];
  }
}

/**
 * 把字节块（可能把多字节 UTF-8 字符切在两块之间）增量解成文本。
 * 优先用运行时自带的 TextDecoder；没有就用手写的最小解码器。
 */
export class Utf8StreamDecoder {
  private leftover: Uint8Array = new Uint8Array(0);
  private native =
    typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;

  push(chunk: Uint8Array): string {
    if (this.native) return this.native.decode(chunk, { stream: true });
    const merged = new Uint8Array(this.leftover.length + chunk.length);
    merged.set(this.leftover, 0);
    merged.set(chunk, this.leftover.length);
    const { text, rest } = decodeUtf8(merged);
    this.leftover = rest;
    return text;
  }

  finish(): string {
    if (this.native) return this.native.decode();
    const rest = this.leftover;
    this.leftover = new Uint8Array(0);
    return decodeUtf8(rest).text;
  }
}

function decodeUtf8(bytes: Uint8Array): { text: string; rest: Uint8Array } {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i];
    if (b < 0x80) {
      out += String.fromCharCode(b);
      i += 1;
      continue;
    }
    let needed: number;
    let cp: number;
    if ((b & 0xe0) === 0xc0) {
      needed = 1;
      cp = b & 0x1f;
    } else if ((b & 0xf0) === 0xe0) {
      needed = 2;
      cp = b & 0x0f;
    } else if ((b & 0xf8) === 0xf0) {
      needed = 3;
      cp = b & 0x07;
    } else {
      i += 1;
      continue;
    }
    if (i + needed >= bytes.length) break;
    let valid = true;
    for (let k = 1; k <= needed; k++) {
      const next = bytes[i + k];
      if ((next & 0xc0) !== 0x80) {
        valid = false;
        break;
      }
      cp = (cp << 6) | (next & 0x3f);
    }
    if (!valid) {
      i += 1;
      continue;
    }
    if (cp > 0xffff) {
      cp -= 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    } else {
      out += String.fromCharCode(cp);
    }
    i += needed + 1;
  }
  return { text: out, rest: bytes.slice(i) };
}

/** 把任意分块的文本按行切开（兼容 \n、\r\n、\r）。 */
export class LineSplitter {
  private buffer = '';

  push(text: string): string[] {
    this.buffer += text;
    return this.drain(false);
  }

  finish(): string[] {
    const lines = this.drain(true);
    if (this.buffer.length) {
      lines.push(this.buffer);
      this.buffer = '';
    }
    return lines;
  }

  private drain(final: boolean): string[] {
    const lines: string[] = [];
    for (;;) {
      const buf = this.buffer;
      if (!buf) break;
      const nl = buf.indexOf('\n');
      const cr = buf.indexOf('\r');
      let idx: number;
      if (nl === -1 && cr === -1) break;
      if (nl === -1) idx = cr;
      else if (cr === -1) idx = nl;
      else idx = Math.min(nl, cr);
      if (buf[idx] === '\r') {
        if (idx === buf.length - 1 && !final) break; // 等下一块确认是不是 \r\n
        lines.push(buf.slice(0, idx));
        const step = buf[idx + 1] === '\n' ? 2 : 1;
        this.buffer = buf.slice(idx + step);
      } else {
        lines.push(buf.slice(0, idx));
        this.buffer = buf.slice(idx + 1);
      }
    }
    return lines;
  }
}
