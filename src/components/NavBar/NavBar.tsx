import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  ChevronDown,
  HelpCircle,
  Layers,
  LifeBuoy,
  MapPin,
  Menu,
  MessageSquareText,
  Navigation,
  Package,
  PhoneCall,
  PlayCircle,
  Truck,
  Warehouse,
  Workflow as WorkflowIcon,
} from 'lucide-react';
import {
  NAV_DIRECT_LINKS,
  NAV_DROPDOWNS,
  SIGN_IN_PLACEHOLDER,
  type NavDropdownGroup,
  type NavDropdownItem,
  type NavIconKey,
} from '@/data/navigation';
import { cn } from '@/lib/utils';
import type { PlaceholderPageInfo } from '@/components/common/PlaceholderDialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

interface NavBarProps {
  onOpenPlaceholder: (item: PlaceholderPageInfo) => void;
}

const HOME_SECTION_IDS = [
  'flow',
  'call',
  'data',
  'integrations',
  'map',
  'roi',
  'pricing',
  'faq',
  'demo',
];

function NavItemIcon({ icon }: { icon: NavIconKey }): JSX.Element {
  const cls = 'h-4 w-4 shrink-0 text-navy';
  switch (icon) {
    case 'layers':
      return <Layers className={cls} aria-hidden="true" />;
    case 'phone':
      return <PhoneCall className={cls} aria-hidden="true" />;
    case 'chart':
      return <BarChart3 className={cls} aria-hidden="true" />;
    case 'alert':
      return <AlertTriangle className={cls} aria-hidden="true" />;
    case 'workflow':
      return <WorkflowIcon className={cls} aria-hidden="true" />;
    case 'message':
      return <MessageSquareText className={cls} aria-hidden="true" />;
    case 'truck':
      return <Truck className={cls} aria-hidden="true" />;
    case 'navigation':
      return <Navigation className={cls} aria-hidden="true" />;
    case 'package':
      return <Package className={cls} aria-hidden="true" />;
    case 'warehouse':
      return <Warehouse className={cls} aria-hidden="true" />;
    case 'pin':
      return <MapPin className={cls} aria-hidden="true" />;
    case 'play':
      return <PlayCircle className={cls} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={cls} aria-hidden="true" />;
    case 'life-buoy':
      return <LifeBuoy className={cls} aria-hidden="true" />;
    case 'help':
      return <HelpCircle className={cls} aria-hidden="true" />;
  }
}

export function NavBar({ onOpenPlaceholder }: NavBarProps): JSX.Element {
  const location = useLocation();
  const navigate = useNavigate();

  const [sheetOpen, setSheetOpen] = useState<boolean>(false);
  const [openMenu, setOpenMenu] = useState<NavDropdownGroup['id'] | null>(null);
  const [activeHomeSection, setActiveHomeSection] = useState<string>('');
  const [expandedMobileGroup, setExpandedMobileGroup] = useState<NavDropdownGroup['id'] | null>(
    'product',
  );

  const navRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Scroll-spy only when on the homepage
  useEffect(() => {
    if (location.pathname !== '/' || typeof IntersectionObserver === 'undefined') {
      setActiveHomeSection('');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) {
          setActiveHomeSection(visible.target.id);
        }
      },
      { threshold: [0.2, 0.5], rootMargin: '-15% 0px -45% 0px' },
    );

    HOME_SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [location.pathname]);

  // Close menus on route change
  useEffect(() => {
    setOpenMenu(null);
    setSheetOpen(false);
  }, [location.pathname, location.hash]);

  // Close dropdown on outside click and Escape key
  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (event: MouseEvent): void => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        const current = openMenu;
        setOpenMenu(null);
        triggerRefs.current[current]?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const handleSelectItem = (item: NavDropdownItem): void => {
    setOpenMenu(null);
    setSheetOpen(false);
    if (item.placeholder) {
      onOpenPlaceholder(item.placeholder);
      return;
    }
    if (item.to) {
      navigate(item.to);
    }
  };

  const handleDropdownKeyDown = (
    event: ReactKeyboardEvent<HTMLDivElement>,
    groupId: NavDropdownGroup['id'],
  ): void => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    );
    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === 'Tab') {
      setOpenMenu(null);
      if (event.shiftKey && currentIndex <= 0) {
        triggerRefs.current[groupId]?.focus();
      }
    }
  };

  const isGroupActive = (group: NavDropdownGroup): boolean => {
    if (openMenu === group.id) return true;
    if (group.matchPrefix && location.pathname.startsWith(group.matchPrefix)) return true;
    if (location.pathname === '/' && activeHomeSection) {
      return group.items.some((item) => item.to === `/#${activeHomeSection}`);
    }
    return false;
  };

  const isItemActive = (item: NavDropdownItem): boolean => {
    if (!item.to) return false;
    const [path, hashPart] = item.to.split('#');
    if (hashPart) {
      return location.pathname === path && location.hash === `#${hashPart}`;
    }
    return location.pathname === path;
  };

  return (
    <>
      <a
        href="#main-content"
        className="fixed -top-32 left-4 z-50 rounded-[10px] bg-navy px-4 py-3 text-sm font-semibold text-surface shadow-xl transition-[top] duration-150 focus:top-3"
      >
        Skip to main content
      </a>

      <nav
        ref={navRef}
        aria-label="Primary navigation"
        className="sticky top-2.5 z-30 mx-auto mt-2.5 w-[min(1160px,calc(100%-24px))]"
      >
        <div className="relative flex items-center justify-between gap-3 rounded-2xl border border-navy/15 bg-surface/95 px-3 py-2 pl-4 shadow-[0_8px_28px_rgba(11,20,38,0.08)] backdrop-blur-md">
          {/* Left: Brand logo */}
          <Link
            to="/"
            className="group inline-flex shrink-0 items-center gap-2.5 text-[17px] font-extrabold tracking-tight text-navy"
          >
            <span
              aria-hidden="true"
              className="grid h-8 w-8 place-items-center rounded-[9px] bg-navy text-sm font-extrabold text-frost transition-transform duration-200 group-hover:scale-105"
            >
              F
            </span>
            <span className="font-sans">FleetVoice AI</span>
          </Link>

          {/* Center: Desktop dropdowns & direct links */}
          <div className="hidden items-center gap-1 lg:flex">
            {NAV_DROPDOWNS.map((group) => {
              const isOpen = openMenu === group.id;
              const active = isGroupActive(group);
              return (
                <div key={group.id} className="relative">
                  <button
                    ref={(el) => {
                      triggerRefs.current[group.id] = el;
                    }}
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    aria-controls={`nav-menu-${group.id}`}
                    onClick={() => setOpenMenu(isOpen ? null : group.id)}
                    className={cn(
                      'inline-flex min-h-[40px] items-center gap-1 rounded-[10px] px-3 py-2 text-[13px] font-semibold transition-colors',
                      active
                        ? 'bg-powder-soft/75 text-navy'
                        : 'text-navy-muted hover:bg-frost hover:text-navy',
                    )}
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 transition-transform duration-200',
                        isOpen && 'rotate-180 text-coral-deep',
                      )}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen ? (
                    <div
                      id={`nav-menu-${group.id}`}
                      role="menu"
                      aria-label={`${group.label} submenu`}
                      onKeyDown={(e) => handleDropdownKeyDown(e, group.id)}
                      className="absolute left-0 top-[calc(100%+10px)] z-50 w-[340px] rounded-2xl border border-navy/15 bg-surface p-2 shadow-[0_24px_56px_rgba(11,20,38,0.16)]"
                    >
                      {group.items.map((item) => {
                        const itemSelected = isItemActive(item);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="menuitem"
                            onClick={() => handleSelectItem(item)}
                            className={cn(
                              'flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition-colors',
                              itemSelected ? 'bg-powder-soft/65' : 'hover:bg-frost',
                            )}
                          >
                            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-navy/10 bg-frost">
                              <NavItemIcon icon={item.icon} />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-navy">
                                {item.label}
                              </span>
                              <span className="mt-0.5 block text-xs leading-snug text-navy-muted">
                                {item.description}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}

            {NAV_DIRECT_LINKS.map((link) => {
              const isActive =
                location.pathname === link.to ||
                (location.pathname === '/' && activeHomeSection === link.id);
              return (
                <Link
                  key={link.id}
                  to={link.to}
                  aria-current={location.pathname === link.to ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-[40px] items-center rounded-[10px] px-3 py-2 text-[13px] font-semibold transition-colors',
                    isActive
                      ? 'bg-powder-soft/75 text-navy'
                      : 'text-navy-muted hover:bg-frost hover:text-navy',
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Right: Enterprise SaaS CTAs + Mobile trigger */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onOpenPlaceholder(SIGN_IN_PLACEHOLDER);
              }}
              className="hidden min-h-[40px] items-center rounded-[10px] px-3 py-2 text-[13px] font-semibold text-navy-muted transition-colors hover:bg-frost hover:text-navy lg:inline-flex"
            >
              Sign In
            </button>

            <Link
              to="/demo"
              className="hidden min-h-[40px] items-center rounded-[10px] border border-navy/15 bg-surface px-3.5 py-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-navy transition-all hover:-translate-y-0.5 hover:shadow-md lg:inline-flex"
            >
              Book a Demo
            </Link>

            <Link to="/demo" className="btn-primary hidden min-h-[40px] px-4 py-2 lg:inline-flex">
              Get Started
            </Link>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label={sheetOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  aria-expanded={sheetOpen}
                  className="grid h-11 w-11 place-items-center rounded-[10px] border border-navy/15 bg-surface text-navy lg:hidden"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
              </SheetTrigger>
              <SheetContent aria-describedby="mobile-nav-desc" className="overflow-y-auto">
                <SheetTitle className="mt-2">FleetVoice AI</SheetTitle>
                <SheetDescription id="mobile-nav-desc" className="mt-1">
                  Voice AI for Logistics Operations.
                </SheetDescription>

                <div className="mt-5 flex flex-col gap-2">
                  {NAV_DROPDOWNS.map((group) => {
                    const expanded = expandedMobileGroup === group.id;
                    return (
                      <div key={group.id} className="rounded-xl border border-navy/10 bg-frost/60">
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() => setExpandedMobileGroup(expanded ? null : group.id)}
                          className="flex w-full items-center justify-between px-3.5 py-3 text-left text-sm font-semibold text-navy"
                        >
                          <span>{group.label}</span>
                          <ChevronDown
                            className={cn(
                              'h-4 w-4 text-navy-muted transition-transform',
                              expanded && 'rotate-180',
                            )}
                            aria-hidden="true"
                          />
                        </button>
                        {expanded ? (
                          <div className="flex flex-col gap-1 border-t border-navy/10 px-2 py-2">
                            {group.items.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleSelectItem(item)}
                                className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-surface"
                              >
                                <NavItemIcon icon={item.icon} />
                                <span>
                                  <span className="block text-sm font-semibold text-navy">
                                    {item.label}
                                  </span>
                                  <span className="block text-xs text-navy-muted">
                                    {item.description}
                                  </span>
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}

                  {NAV_DIRECT_LINKS.map((link) => (
                    <Link
                      key={link.id}
                      to={link.to}
                      onClick={() => setSheetOpen(false)}
                      className="rounded-xl border border-navy/10 bg-frost/60 px-3.5 py-3 text-sm font-semibold text-navy transition-colors hover:bg-frost"
                    >
                      {link.label}
                    </Link>
                  ))}

                  <div className="mt-3 flex flex-col gap-2 border-t border-navy/15 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setSheetOpen(false);
                        onOpenPlaceholder(SIGN_IN_PLACEHOLDER);
                      }}
                      className="min-h-[44px] rounded-[10px] border border-navy/15 bg-surface px-4 py-2.5 text-sm font-semibold text-navy"
                    >
                      Sign In
                    </button>
                    <Link
                      to="/demo"
                      onClick={() => setSheetOpen(false)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-navy/15 bg-frost px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-navy"
                    >
                      Book a Demo
                    </Link>
                    <Link
                      to="/demo"
                      onClick={() => setSheetOpen(false)}
                      className="btn-primary w-full"
                    >
                      Get Started
                    </Link>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>
    </>
  );
}
