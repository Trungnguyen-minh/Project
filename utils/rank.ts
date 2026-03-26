export function getRank(points: number) {
  if (points >= 500) return "💎 Kim Cương";
  if (points >= 300) return "🏆 Bạch Kim";
  if (points >= 150) return "🥇 Vàng";
  if (points >= 50) return "🥈 Bạc";
  return "🥉 Đồng";
}
