import { useState, useRef, useEffect, useContext } from "react";
import { User, CreditCard, HelpCircle, FileText, LogOut, ChevronDown, Home, Calendar } from "lucide-react";

interface UserMenuProps {
  userEmail: string;
  onLogout: () => void;
}

export function UserMenu({ userEmail, onLogout }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const menuItems = [
    { icon: Home, label: "Dashboard", href: "#dashboard" },
    { icon: Calendar, label: "Meetings", href: "#meetings" },
    { icon: User, label: "My Account", href: "#account" },
    { icon: CreditCard, label: "Billing", href: "#billing" },
    { icon: HelpCircle, label: "Support", href: "#support" },
  ];

  const displayName = userEmail.split('@')[0];
  const initial = userEmail.charAt(0).toUpperCase();

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors ${isOpen ? 'bg-neutral-100' : 'hover:bg-neutral-100'}`}
      >
        <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center flex-shrink-0">
          <span className="text-white text-xs font-medium">{initial}</span>
        </div>
        <div className="hidden md:flex flex-col items-start">
          <span className="text-xs font-medium text-neutral-900 leading-tight">{displayName}</span>
          <span className="text-[10px] text-neutral-500 leading-tight">free</span>
        </div>
        <ChevronDown className={`h-3 w-3 text-neutral-500 transition-transform duration-200 hidden md:block ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-1 w-44 bg-white rounded-lg shadow-md border border-neutral-200 overflow-hidden z-50">

          {/* User Info Header */}
          <div className="px-3 py-2.5">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-medium">{initial}</span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-neutral-900 truncate leading-tight">{displayName}</p>
                <p className="text-[10px] text-neutral-500 truncate leading-tight">{userEmail}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <span className="px-1.5 py-px rounded bg-indigo-100 text-indigo-700 text-[10px] font-semibold tracking-wide uppercase">Personal</span>
              <span className="px-1.5 py-px rounded bg-neutral-100 text-neutral-500 text-[10px]">free</span>
            </div>
          </div>

          <div className="border-t border-neutral-100" />

          {/* Nav Items */}
          <div className="py-0.5">
            {menuItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="flex items-center gap-2 px-3 py-1.5 text-xs text-neutral-600 hover:bg-neutral-50 transition-colors"
                onClick={() => setIsOpen(false)}
              >
                <item.icon className="h-3 w-3 text-neutral-400 flex-shrink-0" />
                {item.label}
              </a>
            ))}
          </div>

          <div className="border-t border-neutral-100" />

          {/* Sign Out */}
          <div className="py-0.5">
            <button
              onClick={() => { setIsOpen(false); onLogout(); }}
              className="flex items-center gap-2 px-3 py-1.5 text-xs text-red-500 hover:bg-red-50 transition-colors w-full"
            >
              <LogOut className="h-3 w-3 flex-shrink-0" />
              Sign out
            </button>
          </div>

        </div>
      )}
    </div>
  );
}