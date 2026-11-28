export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-white border-t border-gray-200 px-6 py-3 flex items-center justify-center gap-2 text-xs text-gray-500">
      <span>© {year} Islamiyyah School Management</span>
      <span className="opacity-40">·</span>
      <a href="#" className="hover:text-primary">
        G-besttech In't Ltd
      </a>
      <span className="opacity-40">·</span>
      <a href="#" className="hover:text-primary">
        
      </a>
    </footer>
  );
}
