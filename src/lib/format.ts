/** 与 Web / Flutter 同一套相对时间规则。 */
export function formatRelativeTime(raw: string, now: number = Date.now()): string {
  const then = new Date(raw);
  if (!raw || Number.isNaN(then.getTime())) return '';
  const diffMs = now - then.getTime();
  const minutes = Math.trunc(diffMs / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${then.getFullYear()}-${pad(then.getMonth() + 1)}-${pad(then.getDate())}`;
}
