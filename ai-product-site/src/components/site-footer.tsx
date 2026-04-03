export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-background/80 px-4 py-8 backdrop-blur-sm sm:px-6">
      <div className="text-muted-foreground mx-auto max-w-6xl text-center text-xs leading-relaxed">
        <p>数据来自项目内采集 JSON，「近一周」按标题中的相对时间估算。</p>
        <p className="mt-1">
          © {new Date().getFullYear()} 内容拆解台
        </p>
      </div>
    </footer>
  );
}
