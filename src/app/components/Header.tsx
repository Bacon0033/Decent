import { useState, useEffect, useRef } from 'react';
import { Menu, Search, User, Globe, ChevronDown, ShoppingCart, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { publicAsset } from '../lib/publicAsset';

interface HeaderProps {
  onCartClick: () => void;
  cartItemCount: number;
  onSupportClick?: () => void;
  onLogoClick?: () => void;
  onProductClick?: (model: 'DE1PRO' | 'DE1XL' | 'DE1XXL') => void;
}

const DEFAULT_ACCOUNT_NAME = 'First Last';
const DEFAULT_ACCOUNT_EMAIL = 'firstlast@mail.com';

export function Header({ onCartClick, cartItemCount, onSupportClick, onLogoClick, onProductClick }: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [headerVisibility, setHeaderVisibility] = useState(1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [languageDropdownOpen, setLanguageDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [accountPopupOpen, setAccountPopupOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [accountStep, setAccountStep] = useState<'login' | 'email' | 'verification' | 'password' | 'name' | 'dashboard' | 'contact' | 'emails' | 'ambassadors' | 'profile' | 'address'>('login');
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [profileNewPassword, setProfileNewPassword] = useState('');
  const [name, setName] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [userAddress, setUserAddress] = useState({
    street: '',
    city: '',
    state: '',
    zip: '',
    country: ''
  });
  const languageDropdownRef = useRef<HTMLDivElement>(null);
  const searchDropdownRef = useRef<HTMLDivElement>(null);
  const accountDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      const hero = document.querySelector<HTMLElement>('[data-machine-explorer="hero"]');
      const heroScrollDistance = Math.max((hero?.offsetHeight ?? window.innerHeight * 13) - window.innerHeight, 1);
      const hideStart = (hero?.offsetTop ?? 0) + heroScrollDistance * 0.047;
      const hideDistance = window.innerHeight * 0.35;
      const revealStart = (hero?.offsetTop ?? 0) + heroScrollDistance;
      const revealDistance = window.innerHeight * 0.4;
      const hideProgress = Math.min(Math.max((window.scrollY - hideStart) / hideDistance, 0), 1);
      const revealProgress = Math.min(Math.max((window.scrollY - revealStart) / revealDistance, 0), 1);
      const visibility = window.scrollY < revealStart ? 1 - hideProgress : revealProgress;

      setHeaderVisibility(visibility);
      setIsScrolled(window.scrollY > hideStart);
      document.documentElement.style.setProperty('--site-header-height', `${72 * visibility}px`);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      document.documentElement.style.removeProperty('--site-header-height');
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (languageDropdownRef.current && !languageDropdownRef.current.contains(event.target as Node)) {
        setLanguageDropdownOpen(false);
      }
    };

    if (languageDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [languageDropdownOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchDropdownRef.current && !searchDropdownRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };

    if (searchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [searchOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(event.target as Node)) {
        setAccountPopupOpen(false);
      }
    };

    if (accountPopupOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [accountPopupOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  const searchSuggestions = [
    'Decent DE1PRO',
    'Decent DE1XL',
    'Portafilter',
    'Tamper',
    'Accessories',
    'Setup Guide',
    'Espresso Recipes',
    'Machine Comparison'
  ].filter(suggestion => 
    suggestion.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSearch = () => {
    if (searchQuery.trim()) {
      console.log('Searching for:', searchQuery);
      // Add actual search logic here
      setSearchOpen(false);
    }
  };

  const handleCreateAccount = () => {
    setAccountStep('email');
  };

  const handleEmailSubmit = () => {
    // Simulate sending verification code
    console.log('Sending verification code to:', email);
    setAccountStep('verification');
  };

  const handleVerificationSubmit = () => {
    // Simulate verification code check
    console.log('Verifying code:', verificationCode);
    setAccountStep('password');
  };

  const handlePasswordSubmit = () => {
    console.log('Password set');
    setAccountStep('name');
  };

  const handleNameSubmit = () => {
    console.log('Account created for:', name);
    setIsLoggedIn(true);
    setAccountStep('dashboard');
  };

  const handleLogin = () => {
    // Simulate login
    setName((currentName) => currentName.trim() || DEFAULT_ACCOUNT_NAME);
    setEmail((currentEmail) => currentEmail.trim() || DEFAULT_ACCOUNT_EMAIL);
    setIsLoggedIn(true);
    setAccountStep('dashboard');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setAccountStep('login');
    setEmail('');
    setPassword('');
    setCurrentPassword('');
    setProfileNewPassword('');
    setName('');
    setVerificationCode('');
  };

  return (
    <header 
      className={`fixed left-0 right-0 top-0 z-50 backdrop-blur-sm will-change-transform ${
        isScrolled ? 'bg-white shadow-sm' : ''
      }`}
      style={{ 
        backgroundColor: isScrolled ? '' : 'rgba(255, 255, 255, 0.96)',
        borderBottom: isScrolled ? '1px solid #E5E5E5' : '1px solid rgba(229, 229, 229, 0.9)',
        opacity: headerVisibility,
        transform: `translate3d(0, ${-100 * (1 - headerVisibility)}%, 0)`,
        pointerEvents: headerVisibility < 0.1 ? 'none' : 'auto',
      }}
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <div className="flex h-[72px] items-center justify-between">
          {/* Logo */}
          <button 
            onClick={onLogoClick}
            className="flex items-center hover:opacity-80 transition-opacity py-2"
            aria-label="Decent home"
          >
            <img src={publicAsset('/images/decent/decent-wordmark.png')} alt="decent" width="373" height="135" decoding="async" className="h-auto w-[96px] sm:w-[102px]" />
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-8 lg:flex">
            <div 
              className="nav-dropdown-trigger relative"
              onMouseEnter={() => setOpenDropdown('machines')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown((current) => current === 'machines' ? null : 'machines')}
                className="flex items-center gap-1 text-primary hover:text-accent transition-colors py-2"
                aria-expanded={openDropdown === 'machines'}
              >
                Machines 
                <motion.div
                  animate={{ rotate: openDropdown === 'machines' ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown className="w-4 h-4" />
                </motion.div>
              </button>
              <AnimatePresence>
                {openDropdown === 'machines' && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="absolute left-0 top-full mt-6 w-56 overflow-hidden rounded-xl border border-gray-100 bg-white p-1 shadow-xl"
                  >
                    <a href="https://decentespresso.com/bengle" target="_blank" rel="noreferrer" className="block px-4 py-3 rounded-lg hover:bg-accent/10 hover:text-accent transition-all">Bengle</a>
                    {(['DE1PRO', 'DE1XL', 'DE1XXL'] as const).map((model) => (
                      <button
                        key={model}
                        type="button"
                        onClick={() => {
                          setOpenDropdown(null);
                          onProductClick?.(model);
                        }}
                        className="block w-full rounded-lg px-4 py-3 text-left transition-colors hover:bg-accent/10 hover:text-accent"
                      >
                        {model}
                      </button>
                    ))}
                    <div className="my-1 border-t border-gray-100"></div>
                    <a href="#" className="block px-4 py-3 rounded-lg hover:bg-accent/10 hover:text-accent transition-all">Compare All</a>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <a href="#accessories" className="text-primary hover:text-accent transition-colors">Accessories</a>
            
            <a href="#why-decent" className="text-primary hover:text-accent transition-colors">Why Decent?</a>
            
            <div 
              className="nav-dropdown-trigger relative"
              onMouseEnter={() => setOpenDropdown('learn')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button className="flex items-center gap-1 text-primary hover:text-accent transition-colors py-2">
                Learn 
                <motion.div
                  animate={{ rotate: openDropdown === 'learn' ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown className="w-4 h-4" />
                </motion.div>
              </button>
              <AnimatePresence>
                {openDropdown === 'learn' && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="absolute left-0 top-full mt-6 w-56 overflow-hidden rounded-xl border border-gray-100 bg-white p-1 shadow-xl"
                  >
                    <a href="#" className="block px-4 py-3 rounded-lg hover:bg-accent/10 hover:text-accent transition-all">Blog</a>
                    <a href="#" className="block px-4 py-3 rounded-lg hover:bg-accent/10 hover:text-accent transition-all">Videos</a>
                    <a href="#" className="block px-4 py-3 rounded-lg hover:bg-accent/10 hover:text-accent transition-all">Free Books</a>
                    <a href="#" className="block px-4 py-3 rounded-lg hover:bg-accent/10 hover:text-accent transition-all">Documentation</a>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div 
              className="nav-dropdown-trigger relative"
              onMouseEnter={() => setOpenDropdown('visit')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button className="flex items-center gap-1 text-primary hover:text-accent transition-colors py-2">
                Visit 
                <motion.div
                  animate={{ rotate: openDropdown === 'visit' ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown className="w-4 h-4" />
                </motion.div>
              </button>
              <AnimatePresence>
                {openDropdown === 'visit' && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="absolute left-0 top-full mt-6 w-56 overflow-hidden rounded-xl border border-gray-100 bg-white p-1 shadow-xl"
                  >
                    <a href="#" className="block px-4 py-3 rounded-lg hover:bg-accent/10 hover:text-accent transition-all">Factory Café</a>
                    <a href="#" className="block px-4 py-3 rounded-lg hover:bg-accent/10 hover:text-accent transition-all">Ambassadors</a>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1 sm:gap-4">
            <button 
              onClick={onSupportClick}
              className="hidden text-primary transition-colors hover:text-accent lg:block"
            >
              Support
            </button>
            
            <div className="relative" ref={searchDropdownRef}>
              <button 
                className="p-2 hover:bg-gray-50 rounded-lg transition-colors"
                onClick={() => setSearchOpen(!searchOpen)}
                aria-label="Search"
                aria-expanded={searchOpen}
              >
                <Search className="w-5 h-5 text-primary" />
              </button>

              <AnimatePresence>
                {searchOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="fixed left-4 right-4 top-[72px] z-50 mt-2 w-auto overflow-hidden rounded-lg border border-gray-100 bg-white shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-6 sm:w-80"
                  >
                    <div className="p-3 border-b border-gray-100">
                      <input
                        type="text"
                        placeholder="Search machines, accessories..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleSearch();
                          }
                        }}
                        className="w-full px-3 py-2 text-primary bg-gray-50 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                        autoFocus
                      />
                    </div>
                    
                    {searchQuery && searchSuggestions.length > 0 && (
                      <div className="py-2 max-h-64 overflow-y-auto">
                        {searchSuggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            onClick={() => {
                              setSearchQuery(suggestion);
                              handleSearch();
                            }}
                            className="w-full px-4 py-2.5 text-left text-primary hover:bg-gray-50 transition-colors flex items-center gap-3"
                          >
                            <Search className="w-4 h-4 text-gray-400" />
                            <span style={{ fontSize: '14px' }}>{suggestion}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchQuery && searchSuggestions.length === 0 && (
                      <div className="px-4 py-8 text-center text-gray-400">
                        No results found for "{searchQuery}"
                      </div>
                    )}

                    {!searchQuery && (
                      <div className="py-2">
                        <div className="px-4 py-2 text-gray-400" style={{ fontSize: '12px' }}>Popular searches</div>
                        {['Decent DE1PRO', 'Portafilter', 'Accessories'].map((suggestion) => (
                          <button
                            key={suggestion}
                            onClick={() => {
                              setSearchQuery(suggestion);
                            }}
                            className="w-full px-4 py-2.5 text-left text-primary hover:bg-gray-50 transition-colors flex items-center gap-3"
                          >
                            <Search className="w-4 h-4 text-gray-400" />
                            <span style={{ fontSize: '14px' }}>{suggestion}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            <div className="relative order-last" ref={accountDropdownRef}>
              <button 
                className="hidden items-center gap-2 rounded-lg p-2 transition-colors hover:bg-gray-50 lg:flex"
                onClick={() => setAccountPopupOpen(!accountPopupOpen)}
                aria-label={isLoggedIn ? `Open account for ${name.trim() || DEFAULT_ACCOUNT_NAME}` : 'Open account'}
              >
                <User className="w-5 h-5 text-primary" />
                {isLoggedIn && (
                  <span className="max-w-28 truncate text-sm font-medium text-primary">
                    {name.trim() || DEFAULT_ACCOUNT_NAME}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {accountPopupOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 z-50 mt-6 w-96 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-lg"
                  >
                    {!isLoggedIn && accountStep === 'login' && (
                      <div className="p-6">
                        <h3 className="mb-4 text-primary">Account</h3>
                        <div className="space-y-3">
                          <button
                            onClick={handleLogin}
                            className="w-full px-4 py-3 bg-[#2d2b2a] hover:bg-[#1a1918] text-white rounded-lg transition-all"
                          >
                            Log In
                          </button>
                          <button
                            onClick={handleCreateAccount}
                            className="w-full px-4 py-3 border border-gray-200 hover:bg-gray-50 text-[#2d2b2a] rounded-lg transition-all"
                          >
                            Create Account
                          </button>
                        </div>
                      </div>
                    )}

                    {!isLoggedIn && accountStep === 'email' && (
                      <div className="p-6">
                        <h3 className="mb-2 text-primary">Create Account</h3>
                        <p className="text-sm text-gray-500 mb-4">Enter your email address</p>
                        <input
                          type="email"
                          placeholder="Email address"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 mb-4"
                          autoFocus
                        />
                        <div className="flex gap-3">
                          <button
                            onClick={() => setAccountStep('login')}
                            className="flex-1 px-4 py-3 border border-gray-200 hover:bg-gray-50 text-[#2d2b2a] rounded-lg transition-all"
                          >
                            Back
                          </button>
                          <button
                            onClick={handleEmailSubmit}
                            disabled={!email}
                            className="flex-1 px-4 py-3 bg-[#2d2b2a] hover:bg-[#1a1918] text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Continue
                          </button>
                        </div>
                      </div>
                    )}

                    {!isLoggedIn && accountStep === 'verification' && (
                      <div className="p-6">
                        <h3 className="mb-2 text-primary">Verify Email</h3>
                        <p className="text-sm text-gray-500 mb-4">Enter the verification code sent to {email}</p>
                        <input
                          type="text"
                          placeholder="Verification code"
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 mb-4"
                          autoFocus
                        />
                        <div className="flex gap-3">
                          <button
                            onClick={() => setAccountStep('email')}
                            className="flex-1 px-4 py-3 border border-gray-200 hover:bg-gray-50 text-[#2d2b2a] rounded-lg transition-all"
                          >
                            Back
                          </button>
                          <button
                            onClick={handleVerificationSubmit}
                            disabled={!verificationCode}
                            className="flex-1 px-4 py-3 bg-[#2d2b2a] hover:bg-[#1a1918] text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Verify
                          </button>
                        </div>
                      </div>
                    )}

                    {!isLoggedIn && accountStep === 'password' && (
                      <div className="p-6">
                        <h3 className="mb-2 text-primary">Set Password</h3>
                        <p className="text-sm text-gray-500 mb-4">Create a secure password</p>
                        <input
                          type="password"
                          placeholder="Password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 mb-4"
                          autoFocus
                        />
                        <div className="flex gap-3">
                          <button
                            onClick={() => setAccountStep('verification')}
                            className="flex-1 px-4 py-3 border border-gray-200 hover:bg-gray-50 text-[#2d2b2a] rounded-lg transition-all"
                          >
                            Back
                          </button>
                          <button
                            onClick={handlePasswordSubmit}
                            disabled={!password || password.length < 6}
                            className="flex-1 px-4 py-3 bg-[#2d2b2a] hover:bg-[#1a1918] text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Continue
                          </button>
                        </div>
                      </div>
                    )}

                    {!isLoggedIn && accountStep === 'name' && (
                      <div className="p-6">
                        <h3 className="mb-2 text-primary">Your Name</h3>
                        <p className="text-sm text-gray-500 mb-4">How should we address you?</p>
                        <input
                          type="text"
                          placeholder="Full name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 mb-4"
                          autoFocus
                        />
                        <div className="flex gap-3">
                          <button
                            onClick={() => setAccountStep('password')}
                            className="flex-1 px-4 py-3 border border-gray-200 hover:bg-gray-50 text-[#2d2b2a] rounded-lg transition-all"
                          >
                            Back
                          </button>
                          <button
                            onClick={handleNameSubmit}
                            disabled={!name}
                            className="flex-1 px-4 py-3 bg-[#2d2b2a] hover:bg-[#1a1918] text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Complete
                          </button>
                        </div>
                      </div>
                    )}

                    {isLoggedIn && accountStep === 'dashboard' && (
                      <div className="p-4">
                        <div className="px-4 py-3 border-b border-gray-100">
                          <p className="text-sm text-gray-500">Signed in as</p>
                          <p className="text-primary">{name.trim() || DEFAULT_ACCOUNT_NAME}</p>
                        </div>
                        <div className="py-2">
                          <button 
                            onClick={() => setAccountStep('contact')}
                            className="w-full px-4 py-3 text-left hover:bg-gray-50 rounded-lg transition-all flex items-start gap-3"
                          >
                            <div className="pt-0.5">
                              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                              </svg>
                            </div>
                            <div>
                              <div className="text-primary">Contact us</div>
                              <div className="text-sm text-gray-500">Send email</div>
                            </div>
                          </button>

                          <button 
                            onClick={() => setAccountStep('emails')}
                            className="w-full px-4 py-3 text-left hover:bg-gray-50 rounded-lg transition-all flex items-start gap-3"
                          >
                            <div className="pt-0.5">
                              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 19v-8.93a2 2 0 01.89-1.664l7-4.666a2 2 0 012.22 0l7 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-1.14.76a2 2 0 01-2.22 0l-1.14-.76" />
                              </svg>
                            </div>
                            <div>
                              <div className="text-primary">Read your email conversation with us</div>
                              <div className="text-sm text-gray-500">Read emails</div>
                            </div>
                          </button>

                          <button 
                            onClick={() => setAccountStep('ambassadors')}
                            className="w-full px-4 py-3 text-left hover:bg-gray-50 rounded-lg transition-all flex items-start gap-3"
                          >
                            <div className="pt-0.5">
                              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                              </svg>
                            </div>
                            <div>
                              <div className="text-primary">Meet a local Decent representative</div>
                              <div className="text-sm text-gray-500">Ambassadors</div>
                            </div>
                          </button>

                          <button 
                            onClick={() => setAccountStep('profile')}
                            className="w-full px-4 py-3 text-left hover:bg-gray-50 rounded-lg transition-all flex items-start gap-3"
                          >
                            <div className="pt-0.5">
                              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              </svg>
                            </div>
                            <div>
                              <div className="text-primary">Update your name, email address or password</div>
                              <div className="text-sm text-gray-500">Profile</div>
                            </div>
                          </button>

                          <button 
                            onClick={() => setAccountStep('address')}
                            className="w-full px-4 py-3 text-left hover:bg-gray-50 rounded-lg transition-all flex items-start gap-3"
                          >
                            <div className="pt-0.5">
                              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                              </svg>
                            </div>
                            <div>
                              <div className="text-primary">Change your postal delivery address</div>
                              <div className="text-sm text-gray-500">Address</div>
                            </div>
                          </button>
                        </div>

                        <div className="border-t border-gray-100 pt-2 pb-2">
                          <button
                            onClick={handleLogout}
                            className="w-full px-4 py-3 text-left hover:bg-red-50 text-red-600 rounded-lg transition-all"
                          >
                            Sign Out
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Contact Page */}
                    {isLoggedIn && accountStep === 'contact' && (
                      <div className="p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <button
                            onClick={() => setAccountStep('dashboard')}
                            className="p-1 hover:bg-gray-100 rounded transition-colors"
                          >
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                          </button>
                          <h3 className="text-primary">Contact Us</h3>
                        </div>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm text-gray-600 mb-2">Subject</label>
                            <input
                              type="text"
                              placeholder="What's this about?"
                              value={contactSubject}
                              onChange={(e) => setContactSubject(e.target.value)}
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                            />
                          </div>
                          <div>
                            <label className="block text-sm text-gray-600 mb-2">Message</label>
                            <textarea
                              placeholder="How can we help you?"
                              value={contactMessage}
                              onChange={(e) => setContactMessage(e.target.value)}
                              rows={5}
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 resize-none"
                            />
                          </div>
                          <button
                            onClick={() => {
                              console.log('Sending message:', { subject: contactSubject, message: contactMessage });
                              setContactMessage('');
                              setContactSubject('');
                              setAccountStep('dashboard');
                            }}
                            disabled={!contactMessage || !contactSubject}
                            className="w-full px-4 py-3 bg-[#2d2b2a] hover:bg-[#1a1918] text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Send Message
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Emails Page */}
                    {isLoggedIn && accountStep === 'emails' && (
                      <div className="p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <button
                            onClick={() => setAccountStep('dashboard')}
                            className="p-1 hover:bg-gray-100 rounded transition-colors"
                          >
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                          </button>
                          <h3 className="text-primary">Email Conversation</h3>
                        </div>
                        
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                          <div className="p-4 bg-gray-50 rounded-lg">
                            <div className="flex justify-between items-start mb-2">
                              <p className="text-sm text-gray-600">Decent Espresso</p>
                              <p className="text-xs text-gray-400">2 days ago</p>
                            </div>
                            <p className="text-primary text-sm mb-1">Welcome to Decent!</p>
                            <p className="text-sm text-gray-600">Thank you for joining the Decent family. We're excited to help you on your espresso journey.</p>
                          </div>

                          <div className="p-4 bg-gray-50 rounded-lg">
                            <div className="flex justify-between items-start mb-2">
                              <p className="text-sm text-gray-600">You</p>
                              <p className="text-xs text-gray-400">1 day ago</p>
                            </div>
                            <p className="text-primary text-sm mb-1">Question about DE1PRO</p>
                            <p className="text-sm text-gray-600">I'm interested in learning more about the DE1PRO features.</p>
                          </div>

                          <div className="p-4 bg-gray-50 rounded-lg">
                            <div className="flex justify-between items-start mb-2">
                              <p className="text-sm text-gray-600">Decent Espresso</p>
                              <p className="text-xs text-gray-400">1 day ago</p>
                            </div>
                            <p className="text-primary text-sm mb-1">RE: Question about DE1PRO</p>
                            <p className="text-sm text-gray-600">The DE1PRO offers advanced flow and pressure profiling with real-time control. Would you like to schedule a demo?</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Ambassadors Page */}
                    {isLoggedIn && accountStep === 'ambassadors' && (
                      <div className="p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <button
                            onClick={() => setAccountStep('dashboard')}
                            className="p-1 hover:bg-gray-100 rounded transition-colors"
                          >
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                          </button>
                          <h3 className="text-primary">Find an Ambassador</h3>
                          <button
                            type="button"
                            className="ml-auto text-xs font-medium text-gray-400 transition-colors hover:text-gray-600"
                          >
                            View on Map
                          </button>
                        </div>
                        
                        <div className="mb-4">
                          <input
                            type="text"
                            placeholder="Enter your city or zip code"
                            className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                          />
                        </div>

                        <div className="space-y-3 max-h-80 overflow-y-auto">
                          <div className="p-4 border border-gray-200 rounded-lg hover:border-accent transition-colors">
                            <p className="text-primary mb-1">Sarah Mitchell</p>
                            <p className="text-sm text-gray-600 mb-2">Seattle, WA</p>
                            <p className="text-sm text-gray-500 mb-3">Coffee expert with 10+ years experience. Specializes in flow profiling and espresso techniques.</p>
                            <button className="text-accent text-sm hover:underline">Contact Sarah</button>
                          </div>

                          <div className="p-4 border border-gray-200 rounded-lg hover:border-accent transition-colors">
                            <p className="text-primary mb-1">James Chen</p>
                            <p className="text-sm text-gray-600 mb-2">Portland, OR</p>
                            <p className="text-sm text-gray-500 mb-3">Former barista champion. Loves teaching advanced extraction techniques.</p>
                            <button className="text-accent text-sm hover:underline">Contact James</button>
                          </div>

                          <div className="p-4 border border-gray-200 rounded-lg hover:border-accent transition-colors">
                            <p className="text-primary mb-1">Maria Rodriguez</p>
                            <p className="text-sm text-gray-600 mb-2">San Francisco, CA</p>
                            <p className="text-sm text-gray-500 mb-3">Passionate about specialty coffee. Hosts weekly tasting sessions.</p>
                            <button className="text-accent text-sm hover:underline">Contact Maria</button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Profile Page */}
                    {isLoggedIn && accountStep === 'profile' && (
                      <div className="p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <button
                            onClick={() => setAccountStep('dashboard')}
                            className="p-1 hover:bg-gray-100 rounded transition-colors"
                          >
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                          </button>
                          <h3 className="text-primary">Profile Settings</h3>
                        </div>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm text-gray-600 mb-2">Name</label>
                            <input
                              type="text"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                            />
                          </div>
                          <div>
                            <label className="block text-sm text-gray-600 mb-2">Email</label>
                            <input
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                            />
                          </div>
                          <div>
                            <label className="block text-sm text-gray-600 mb-2">New Password</label>
                            <input
                              type="password"
                              placeholder="Leave blank to keep current"
                              value={profileNewPassword}
                              onChange={(e) => setProfileNewPassword(e.target.value)}
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                            />
                          </div>
                          <div className="border-t border-gray-100 pt-4">
                            <label className="block text-sm text-gray-600 mb-2">Current Password</label>
                            <input
                              type="password"
                              placeholder="Required to save changes"
                              value={currentPassword}
                              onChange={(e) => setCurrentPassword(e.target.value)}
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                              autoComplete="current-password"
                              required
                            />
                          </div>
                          <button
                            onClick={() => {
                              console.log('Profile updated');
                              setCurrentPassword('');
                              setProfileNewPassword('');
                              setAccountStep('dashboard');
                            }}
                            disabled={!currentPassword.trim()}
                            className="w-full px-4 py-3 bg-[#2d2b2a] hover:bg-[#1a1918] text-white rounded-lg transition-all disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Address Page */}
                    {isLoggedIn && accountStep === 'address' && (
                      <div className="p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <button
                            onClick={() => setAccountStep('dashboard')}
                            className="p-1 hover:bg-gray-100 rounded transition-colors"
                          >
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                          </button>
                          <h3 className="text-primary">Delivery Address</h3>
                        </div>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm text-gray-600 mb-2">Street Address</label>
                            <input
                              type="text"
                              placeholder="123 Main St"
                              value={userAddress.street}
                              onChange={(e) => setUserAddress({...userAddress, street: e.target.value})}
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-sm text-gray-600 mb-2">City</label>
                              <input
                                type="text"
                                placeholder="Seattle"
                                value={userAddress.city}
                                onChange={(e) => setUserAddress({...userAddress, city: e.target.value})}
                                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                              />
                            </div>
                            <div>
                              <label className="block text-sm text-gray-600 mb-2">State</label>
                              <input
                                type="text"
                                placeholder="WA"
                                value={userAddress.state}
                                onChange={(e) => setUserAddress({...userAddress, state: e.target.value})}
                                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-sm text-gray-600 mb-2">Zip Code</label>
                              <input
                                type="text"
                                placeholder="98101"
                                value={userAddress.zip}
                                onChange={(e) => setUserAddress({...userAddress, zip: e.target.value})}
                                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                              />
                            </div>
                            <div>
                              <label className="block text-sm text-gray-600 mb-2">Country</label>
                              <input
                                type="text"
                                placeholder="USA"
                                value={userAddress.country}
                                onChange={(e) => setUserAddress({...userAddress, country: e.target.value})}
                                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                              />
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              console.log('Address updated:', userAddress);
                              setAccountStep('dashboard');
                            }}
                            className="w-full px-4 py-3 bg-[#2d2b2a] hover:bg-[#1a1918] text-white rounded-lg transition-all"
                          >
                            Save Address
                          </button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            <button 
              onClick={onCartClick}
              className="relative p-2 hover:bg-gray-50 rounded-lg transition-colors group"
              aria-label="Open cart"
            >
              <ShoppingCart className="h-5 w-5 text-primary transition-colors group-hover:text-accent" />
              {cartItemCount > 0 && (
                <motion.span 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-white rounded-full flex items-center justify-center" 
                  style={{ fontSize: '11px' }}
                >
                  {cartItemCount}
                </motion.span>
              )}
            </button>
            
            <div className="relative hidden lg:block" ref={languageDropdownRef}>
              <button 
                className="p-2 hover:bg-gray-50 rounded-lg transition-colors"
                onClick={() => setLanguageDropdownOpen(!languageDropdownOpen)}
                aria-label="Choose language"
                aria-expanded={languageDropdownOpen}
              >
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-primary">
                  <path d="M20.58 19.37L17.59 11.01C17.38 10.46 16.91 10.12 16.37 10.12C15.83 10.12 15.37 10.46 15.14 11.03L12.16 19.37C12.02 19.76 12.22 20.19 12.61 20.33C13 20.47 13.43 20.27 13.57 19.88L14.19 18.15H18.54L19.16 19.88C19.27 20.19 19.56 20.38 19.87 20.38C19.95 20.38 20.04 20.37 20.12 20.34C20.51 20.2 20.71 19.77 20.57 19.38L20.58 19.37ZM14.74 16.64L16.38 12.05L18.02 16.64H14.74ZM12.19 7.85C9.92999 11.42 7.89 13.58 5.41 15.02C5.29 15.09 5.16 15.12 5.04 15.12C4.78 15.12 4.53 14.99 4.39 14.75C4.18 14.39 4.3 13.93 4.66 13.73C6.75999 12.51 8.48 10.76 10.41 7.86H4.12C3.71 7.86 3.37 7.52 3.37 7.11C3.37 6.7 3.71 6.36 4.12 6.36H7.87V4.38C7.87 3.97 8.21 3.63 8.62 3.63C9.02999 3.63 9.37 3.97 9.37 4.38V6.36H13.12C13.53 6.36 13.87 6.7 13.87 7.11C13.87 7.52 13.53 7.86 13.12 7.86H12.18L12.19 7.85ZM12.23 15.12C12.1 15.12 11.97 15.09 11.85 15.02C11.2 14.64 10.57 14.22 9.97999 13.78C9.64999 13.53 9.58 13.06 9.83 12.73C10.08 12.4 10.55 12.33 10.88 12.58C11.42 12.99 12.01 13.37 12.61 13.72C12.97 13.93 13.09 14.39 12.88 14.75C12.74 14.99 12.49 15.12 12.23 15.12Z" fill="currentColor" />
                </svg>
              </button>

              <AnimatePresence>
                {languageDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 z-50 mt-6 w-48 overflow-hidden rounded-xl border border-gray-100 bg-white py-2 shadow-lg"
                  >
                    {[
                      'English',
                      'Español',
                      'Français',
                      'Deutsch',
                      '日本語',
                      '中文',
                      'Italiano',
                      'Português',
                      '한국어',
                      'Русский',
                      'العربية'
                    ].map((language) => (
                      <button
                        key={language}
                        onClick={() => setLanguageDropdownOpen(false)}
                        className="w-full px-4 py-2.5 text-left text-primary hover:bg-gray-50 transition-colors"
                        style={{ fontSize: '14px' }}
                      >
                        {language}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile menu button */}
            <button 
              className="lg:hidden p-2 hover:bg-gray-50 rounded-lg transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5 text-primary" /> : <Menu className="w-5 h-5 text-primary" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="mobile-nav-panel fixed inset-x-0 top-[72px] max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain border-t border-border bg-white shadow-[0_24px_50px_rgba(0,0,0,0.14)] lg:hidden">
          <div className="mx-auto max-w-[1400px] space-y-3 px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div>
              <div className="text-muted-foreground mb-2" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Machines</div>
              <div className="space-y-2 pl-4">
                <a href="https://decentespresso.com/bengle" target="_blank" rel="noreferrer" className="block py-2 text-primary">Bengle</a>
                {(['DE1PRO', 'DE1XL', 'DE1XXL'] as const).map((model) => (
                  <button
                    key={model}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onProductClick?.(model);
                    }}
                    className="block w-full py-2 text-left text-primary"
                  >
                    {model}
                  </button>
                ))}
                <a href="#models" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-primary">Compare</a>
              </div>
            </div>
            
            <div>
              <a href="#accessories" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-primary">Accessories</a>
            </div>
            
            <div>
              <a href="#why-decent" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-primary">Why Decent?</a>
            </div>
            
            <div>
              <div className="text-muted-foreground mb-2" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Learn</div>
              <div className="space-y-2 pl-4">
                <a href="#stories" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-primary">Blog</a>
                <a href="#stories" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-primary">Videos</a>
                <a href="#" className="block py-2 text-primary">Free Books</a>
                <a href="#" className="block py-2 text-primary">Documentation</a>
              </div>
            </div>
            
            <div>
              <div className="text-muted-foreground mb-2" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Visit</div>
              <div className="space-y-2 pl-4">
                <a href="#" className="block py-2 text-primary">Factory Café</a>
                <a href="#ambassadors" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-primary">Ambassadors</a>
              </div>
            </div>
            
            <div>
              <button 
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSupportClick?.();
                }}
                className="block py-2 text-primary text-left w-full"
              >
                Support
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
