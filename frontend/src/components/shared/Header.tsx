// components/shared/Header.tsx
import { useState, useRef, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Home, 
  Calendar, 
  User, 
  CreditCard, 
  HelpCircle, 
  LogOut, 
  ChevronDown,
  Users,
  Building2,
  UserCircle,
  Mail,
  Crown,
  Menu,
  X
} from 'lucide-react';
import { AuthContext } from '../../src/context/AuthContext';
import meethubLogo from '../../assets/meethub_updated_logo.png';

interface HeaderProps {
  currentMode: string;
  onModeChange?: (mode: string) => void;
  userEmail: string;
  onLogout: () => void;
  userId: string;
  accountType?: 'user' | 'company';
  showCompanyBadge?: boolean;
  showUpgradeButton?: boolean;
  onUpgradeClick?: () => void;
}

export function Header({ 
  currentMode, 
  onModeChange, 
  userEmail, 
  onLogout, 
  userId,
  accountType = 'user',
  showCompanyBadge = false,
  showUpgradeButton = false,
  onUpgradeClick
}: HeaderProps) {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user, userPlan } = useContext(AuthContext);
  
  const userName = user?.name || userEmail.split('@')[0];
  const isCompany = accountType === 'company' || showCompanyBadge;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavigation = (mode: string, path: string) => {
    if (onModeChange) {
      onModeChange(mode);
    }
    navigate(`/${userId}/dashboard/${path}`);
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  const navigationItems = isCompany ? [
    { id: 'welcome', label: 'Dashboard', icon: Home, path: '' },
    { id: 'recent', label: 'Meetings', icon: Calendar, path: 'recentMeeting' },
    { id: 'team', label: 'Team', icon: Users, path: 'team' },
    { id: 'account', label: 'Account', icon: User, path: 'account' },
    { id: 'billing', label: 'Billing', icon: CreditCard, path: 'billing' },
    { id: 'support', label: 'Support', icon: HelpCircle, path: 'support' },
  ] : [
    { id: 'welcome', label: 'Dashboard', icon: Home, path: '' },
    { id: 'recent', label: 'Meetings', icon: Calendar, path: 'recent' },
    { id: 'account', label: 'My Account', icon: User, path: 'account' },
    { id: 'billing', label: 'Billing', icon: CreditCard, path: 'billing' },
    { id: 'support', label: 'Support', icon: HelpCircle, path: 'support' },
  ];

  return (
    <header 
      style={{
        background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.84) 100%)',
        borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        backdropFilter: 'blur(18px)',
        boxShadow: '0 8px 30px rgba(15, 23, 42, 0.04)'
      }}
    >
      <div 
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '0 16px'
        }}
        className="dashboard-header-shell"
      >
        <div 
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: '58px', /* reduced from 64px */
            gap: '12px'
          }}
          className="dashboard-header-row"
        >
          {/* Logo Section */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button 
              onClick={() => handleNavigation('welcome', '')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                transition: 'opacity 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.8'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              <img
                src={meethubLogo}
                alt="MeetHub Logo"
                style={{
                  height: '36px',
                  width: '36px',
                  borderRadius: '10px',
                  objectFit: 'contain'
                }}
              />
              <span 
                style={{
                  fontSize: '17px',
                  fontWeight: 'bold',
                  color: '#111827'
                }}
                className="hide-on-small-mobile"
              >
                MeetHub
              </span>
              {showCompanyBadge && (
                <span 
                  style={{
                    padding: '2px 8px',
                    backgroundColor: '#dbeafe',
                    color: '#1d4ed8',
                    fontSize: '11px',
                    borderRadius: '9999px',
                    fontWeight: 500
                  }}
                  className="hide-on-mobile"
                >
                  Company
                </span>
              )}
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav 
            style={{
              display: 'none',
              alignItems: 'center',
              gap: '10px',
              padding: '6px',
              borderRadius: '999px',
              background: 'rgba(248, 250, 252, 0.9)',
              border: '1px solid rgba(226, 232, 240, 0.9)'
            }}
            className="desktop-nav dashboard-desktop-nav"
          >
            {navigationItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavigation(item.id, item.path)}
                style={{
                  fontSize: '13px',
                  color: currentMode === item.id ? '#0f172a' : '#475569',
                  fontWeight: currentMode === item.id ? 600 : 500,
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  border: 'none',
                  background: currentMode === item.id ? 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)' : 'transparent',
                  cursor: 'pointer',
                  padding: '10px 14px',
                  borderRadius: '999px',
                  boxShadow: currentMode === item.id ? '0 8px 18px rgba(15, 23, 42, 0.08)' : 'none'
                }}
                onMouseEnter={(e) => {
                  if (currentMode !== item.id) {
                    e.currentTarget.style.color = '#0f172a';
                    e.currentTarget.style.background = 'rgba(255,255,255,0.75)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (currentMode !== item.id) {
                    e.currentTarget.style.color = '#475569';
                    e.currentTarget.style.background = 'transparent';
                  }
                }}
              >
                <item.icon style={{ width: '14px', height: '14px' }} />
                {item.label}
              </button>
            ))}

            {showUpgradeButton && onUpgradeClick && (
              <button
                onClick={onUpgradeClick}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                  color: 'white',
                  padding: '10px 16px',
                  borderRadius: '999px',
                  fontWeight: 600,
                  fontSize: '13px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: '0 10px 22px rgba(234, 88, 12, 0.25)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                }}
              >
                <Crown style={{ width: '14px', height: '14px' }} />
                Upgrade
              </button>
            )}
          </nav>

          {/* Right Side: Mobile Menu + User Menu */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }} className="dashboard-header-actions">
            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              style={{
                display: 'none',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px',
                borderRadius: '8px',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                transition: 'background-color 0.2s'
              }}
              className="mobile-menu-button"
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              {isMobileMenuOpen ? (
                <X style={{ width: '22px', height: '22px', color: '#374151' }} />
              ) : (
                <Menu style={{ width: '22px', height: '22px', color: '#374151' }} />
              )}
            </button>

            {/* User Menu */}
            <div style={{ position: 'relative' }} ref={menuRef}>
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 8px',
                  borderRadius: '999px',
                  border: '1px solid rgba(226, 232, 240, 0.9)',
                  background: 'rgba(255,255,255,0.7)',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: '0 6px 20px rgba(15, 23, 42, 0.05)'
                }}
                className="dashboard-user-trigger"
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#ffffff';
                  e.currentTarget.style.borderColor = '#cbd5e1';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.7)';
                  e.currentTarget.style.borderColor = 'rgba(226, 232, 240, 0.9)';
                }}
              >
                {/* User Avatar */}
                <div 
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    background: isCompany 
                      ? 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)'
                      : 'linear-gradient(135deg, #3b82f6 0%, #a855f7 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '13px',
                    fontWeight: 600,
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35)'
                  }}
                >
                  {isCompany ? (
                    <Building2 style={{ width: '14px', height: '14px' }} />
                  ) : (
                    userName.charAt(0).toUpperCase()
                  )}
                </div>

                {/* User Info (Desktop) */}
                <div 
                  style={{
                    textAlign: 'left',
                    display: 'none'
                  }}
                  className="user-info-desktop"
                >
                  <p 
                    style={{
                      fontSize: '13px',
                      fontWeight: 500,
                      color: '#111827',
                      margin: 0
                    }}
                  >
                    {userName}
                  </p>
                  <p 
                    style={{
                      fontSize: '11px',
                      color: '#6b7280',
                      margin: 0
                    }}
                  >
                    {isCompany ? 'Company Account' : userPlan || 'Free Plan'}
                  </p>
                </div>

                <ChevronDown 
                  style={{
                    width: '14px',
                    height: '14px',
                    color: '#6b7280',
                    transition: 'transform 0.2s',
                    transform: isUserMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                  }}
                  className="hide-on-mobile"
                />
              </button>

              {/* User Dropdown Menu */}
              {isUserMenuOpen && (
                <div 
                  style={{
                    position: 'absolute',
                    right: 0,
                    marginTop: '8px',
                    width: '248px',
                    background: 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(248,250,252,0.98) 100%)',
                    borderRadius: '18px',
                    boxShadow: '0 24px 48px rgba(15, 23, 42, 0.14)',
                    border: '1px solid rgba(226, 232, 240, 0.9)',
                    padding: '8px 0',
                  animation: 'fadeIn 0.2s ease-in',
                  zIndex: 50
                }}
                className="dashboard-user-dropdown"
              >
                  {/* User Info Header */}
                  <div 
                    style={{
                      padding: '10px 14px',
                      borderBottom: '1px solid #f3f4f6'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                      <div 
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          background: isCompany 
                            ? 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)'
                            : 'linear-gradient(135deg, #3b82f6 0%, #a855f7 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontSize: '14px',
                          fontWeight: 600,
                          flexShrink: 0
                        }}
                      >
                        {isCompany ? (
                          <Building2 style={{ width: '16px', height: '16px' }} />
                        ) : (
                          userName.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '2px' }}>
                          <UserCircle style={{ width: '12px', height: '12px', color: '#6b7280', flexShrink: 0 }} />
                          <p 
                            style={{
                              fontSize: '13px',
                              fontWeight: 600,
                              color: '#111827',
                              margin: 0,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {userName}
                          </p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <Mail style={{ width: '12px', height: '12px', color: '#6b7280', flexShrink: 0 }} />
                          <p 
                            style={{
                              fontSize: '11px',
                              color: '#6b7280',
                              margin: 0,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                            title={userEmail}
                          >
                            {userEmail}
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Account Type Badge */}
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <span 
                        style={{
                          padding: '3px 7px',
                          backgroundColor: isCompany ? '#ede9fe' : '#dbeafe',
                          color: isCompany ? '#6b21a8' : '#1e40af',
                          fontSize: '10px',
                          borderRadius: '6px',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}
                      >
                        {isCompany ? 'Company' : 'Personal'}
                      </span>
                      {userPlan && (
                        <span 
                          style={{
                            padding: '3px 7px',
                            backgroundColor: '#f3f4f6',
                            color: '#374151',
                            fontSize: '10px',
                            borderRadius: '6px',
                            fontWeight: 500
                          }}
                        >
                          {userPlan}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {/* Navigation Items */}
                  <div style={{ padding: '4px 0' }}>
                    {navigationItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleNavigation(item.id, item.path)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '8px 14px',
                          fontSize: '13px', /* reduced from 14px */
                          color: '#374151',
                          width: '100%',
                          border: 'none',
                          background: 'none',
                          cursor: 'pointer',
                          transition: 'background-color 0.2s',
                          textAlign: 'left'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <item.icon style={{ height: '14px', width: '14px', color: '#6b7280' }} />
                        {item.label}
                      </button>
                    ))}
                  </div>

                  {/* Upgrade Button in Menu */}
                  {showUpgradeButton && onUpgradeClick && (
                    <div style={{ padding: '6px 14px', borderTop: '1px solid #f3f4f6' }}>
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onUpgradeClick();
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                          color: 'white',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          fontWeight: 600,
                          fontSize: '13px',
                          border: 'none',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <Crown style={{ width: '14px', height: '14px' }} />
                        Upgrade Plan
                      </button>
                    </div>
                  )}

                  {/* Logout */}
                  <div style={{ borderTop: '1px solid #f3f4f6', padding: '4px 0' }}>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onLogout();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 14px',
                        fontSize: '13px',
                        color: '#dc2626',
                        width: '100%',
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s',
                        textAlign: 'left'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fef2f2'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <LogOut style={{ height: '14px', width: '14px' }} />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {isMobileMenuOpen && (
        <div 
          ref={mobileMenuRef}
          style={{
            position: 'absolute',
            top: '58px',
            left: 0,
            right: 0,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(248,250,252,0.98) 100%)',
            borderBottom: '1px solid rgba(226, 232, 240, 0.95)',
            boxShadow: '0 18px 32px rgba(15, 23, 42, 0.10)',
            animation: 'slideDown 0.2s ease-out',
            zIndex: 30
          }}
          className="mobile-nav-menu"
        >
          <div style={{ padding: '12px' }}>
            {navigationItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavigation(item.id, item.path)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  fontSize: '13px',
                  color: currentMode === item.id ? '#2563eb' : '#374151',
                  fontWeight: currentMode === item.id ? 500 : 400,
                  width: '100%',
                  border: 'none',
                  background: currentMode === item.id ? '#eff6ff' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  textAlign: 'left',
                  borderRadius: '8px',
                  marginBottom: '2px'
                }}
                onMouseEnter={(e) => {
                  if (currentMode !== item.id) {
                    e.currentTarget.style.backgroundColor = '#f9fafb';
                  }
                }}
                onMouseLeave={(e) => {
                  if (currentMode !== item.id) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }
                }}
              >
                <item.icon style={{ height: '16px', width: '16px' }} />
                {item.label}
              </button>
            ))}

            {showUpgradeButton && onUpgradeClick && (
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onUpgradeClick();
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                  color: 'white',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '13px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  marginTop: '10px'
                }}
              >
                <Crown style={{ width: '14px', height: '14px' }} />
                Upgrade Plan
              </button>
            )}
          </div>
        </div>
      )}

      {/* Styles */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (min-width: 768px) {
          .desktop-nav { display: flex !important; }
          .mobile-menu-button { display: none !important; }
          .mobile-nav-menu { display: none !important; }
          .user-info-desktop { display: block !important; }
        }
        @media (max-width: 1150px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-button { display: flex !important; }
          .dashboard-header-row { gap: 8px !important; }
          .dashboard-user-trigger { padding: 8px 10px !important; }
          .user-info-desktop { display: none !important; }
        }
        @media (min-width: 1151px) and (max-width: 1320px) {
          .dashboard-desktop-nav { gap: 6px !important; padding: 5px !important; }
          .dashboard-user-trigger { padding: 8px 10px !important; }
        }
        @media (max-width: 767px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-button { display: flex !important; }
          .user-info-desktop { display: none !important; }
          .dashboard-header-shell { padding: 0 12px !important; }
          .dashboard-header-actions { gap: 8px !important; }
          .dashboard-user-dropdown {
            position: fixed !important;
            top: 68px !important;
            right: 12px !important;
            left: 12px !important;
            width: auto !important;
            margin-top: 0 !important;
          }
        }
        @media (max-width: 480px) {
          .hide-on-mobile { display: none !important; }
          .dashboard-header-shell { padding: 0 10px !important; }
          .mobile-nav-menu { left: 8px !important; right: 8px !important; top: 62px !important; border-radius: 18px !important; border: 1px solid rgba(226, 232, 240, 0.95) !important; overflow: hidden !important; }
          .dashboard-user-dropdown { top: 62px !important; left: 8px !important; right: 8px !important; }
        }
        @media (max-width: 360px) {
          .hide-on-small-mobile { display: none !important; }
        }
      `}</style>
    </header>
  );
}
