const TopBar = () => {
  return (
    <nav className="fixed top-0 z-50 bg-white/80 dark:bg-stone-900/80 backdrop-blur-md shadow-sm border-b border-black/5 flex justify-between items-center w-full px-6 py-4 h-16">
      <div className="flex items-center gap-8">
        <span className="text-2xl font-extrabold text-green-900 dark:text-green-500 font-['Manrope'] tracking-tighter">Verdant Hearth</span>
      </div>
      <div className="flex items-center gap-4">
        {/* Profile or other icons can be added here */}
      </div>
    </nav>
  );
};

export default TopBar;
