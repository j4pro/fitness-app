export function greeting(now: Date): string {
  const h = now.getHours();
  if (h < 12) {
    return 'Good morning';
  }
  return h < 18 ? 'Good afternoon' : 'Good evening';
}
