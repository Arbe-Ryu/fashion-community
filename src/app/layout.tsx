// 루트 레이아웃은 [locale]/layout.tsx 가 <html lang> 을 담당하므로 children 만 통과
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
