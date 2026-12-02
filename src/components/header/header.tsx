import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

import { NAVIGATION_ITEMS } from '@consts/navigation';
import { PART_CATEGORY_NAMES, PART_CATEGORY_ORDER } from '@consts/parts';
import { THEME, THEME_STORAGE_KEY } from '@consts/theme';
import {
	VEHICLE_CATEGORY_NAMES,
	VEHICLE_CATEGORY_ORDER,
} from '@consts/vehicles';
import { useParts, useVehicles } from '@hooks/';
import type {NavDropdownItem, NavItem } from '@lt/navigation';
import type { PartCategoryKey} from '@lt/parts';
import type { ThemeType} from '@lt/theme';
import type{VehicleCategoryKey } from '@lt/vehicles';
import { AppImage } from '@shared/components/app-image';
import {getUniqueAndSorted} from '@utils/';
import {
	resolveImageSrc,
} from '@utils/formatters/imageFormatter';
import { normalizeText} from '@utils/formatters/textFormatter';
import { createStyles } from '@utils/helpers/';
import {
	CircleUserRound,
	Heart,
	Menu,
	Monitor,
	Moon,
	Plus,
	Search,
	Sun,
	X,
} from 'lucide-react';

import style from './scss/header.module.scss';

const DESKTOP_BREAKPOINT_PX = 950;
const DROPDOWN_CLOSE_DELAY_MS = 120;
const LOGO_SRC = 'assets/images/logo.svg';
const DEFAULT_LOCALE = 'uk';

const THEME_OPTIONS: ReadonlyArray<{
	value: ThemeType;
	title: string;
	Icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
	{ value: THEME.LIGHT, title: 'Світла тема', Icon: Sun },
	{ value: THEME.DARK, title: 'Темна тема', Icon: Moon },
	{ value: THEME.SYSTEM, title: 'Системна тема', Icon: Monitor },
];

const readInitialTheme = (): ThemeType => {
	if (typeof window === 'undefined') {
		return THEME.SYSTEM;
	}

	const savedTheme = window.localStorage.getItem(
		THEME_STORAGE_KEY,
	) as ThemeType | null;
	if (
		savedTheme === THEME.LIGHT ||
		savedTheme === THEME.DARK ||
		savedTheme === THEME.SYSTEM
	) {
		return savedTheme;
	}

	return THEME.SYSTEM;
};

const syncBodyThemeClass = (targetTheme: ThemeType): void => {
	const body = document.body;
	const shouldUseDark =
		targetTheme === THEME.DARK ||
		(targetTheme === THEME.SYSTEM &&
			window.matchMedia('(prefers-color-scheme: dark)').matches);

	if (shouldUseDark) {
		body.classList.add('dark');
		return;
	}

	body.classList.remove('dark');
	if (body.classList.length === 0) {
		body.removeAttribute('class');
	}
};

const sortByOrder = (
	items: readonly string[],
	order: readonly string[],
	locale = DEFAULT_LOCALE,
): string[] => {
	const orderMap = new Map(
		order.map((key, index) => [key.toLocaleLowerCase(locale), index]),
	);

	return [...items].sort((a, b) => {
		const indexA = orderMap.get(a.toLocaleLowerCase(locale));
		const indexB = orderMap.get(b.toLocaleLowerCase(locale));

		if (indexA !== undefined && indexB !== undefined) {
			return indexA - indexB;
		}
		if (indexA !== undefined) {
			return -1;
		}
		if (indexB !== undefined) {
			return 1;
		}
		return a.localeCompare(b, locale, { sensitivity: 'base' });
	});
};

const getCategoryLabel = (
	categoryKey: string,
	dictionary: Record<string, string>,
): string => {
	const normalizedKey = categoryKey.trim();
	const rawLabel = dictionary[normalizedKey] ?? normalizedKey;
	return normalizeText(rawLabel) || normalizedKey;
};

export const Header: React.FC = () => {
	const location = useLocation();
	const s = createStyles(style);

	const { data: vehicles = [] } = useVehicles();
	const { data: parts = [] } = useParts();

	const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
	const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
	const [pinnedDropdown, setPinnedDropdown] = useState<string | null>(null);
	const [theme, setTheme] = useState<ThemeType>(readInitialTheme);

	const headerRef = useRef<HTMLElement>(null);
	const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const clearCloseTimeout = useCallback(() => {
		if (closeTimeoutRef.current) {
			clearTimeout(closeTimeoutRef.current);
			closeTimeoutRef.current = null;
		}
	}, []);

	const closeAllMenus = useCallback(() => {
		clearCloseTimeout();
		setIsMenuOpen(false);
		setActiveDropdown(null);
		setPinnedDropdown(null);
	}, [clearCloseTimeout]);

	useEffect(() => {
		return () => {
			clearCloseTimeout();
		};
	}, [clearCloseTimeout]);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				headerRef.current &&
				!headerRef.current.contains(event.target as Node)
			) {
				closeAllMenus();
			}
		};

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				closeAllMenus();
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		document.addEventListener('keydown', handleKeyDown);

		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
			document.removeEventListener('keydown', handleKeyDown);
		};
	}, [closeAllMenus]);

	const uniqueVehicleCategories = useMemo(() => {
		const rawCategories = vehicles.map((vehicle) => vehicle.category);
		return sortByOrder(
			getUniqueAndSorted(rawCategories, DEFAULT_LOCALE),
			VEHICLE_CATEGORY_ORDER,
			DEFAULT_LOCALE,
		);
	}, [vehicles]);

	const uniquePartCategories = useMemo(() => {
		const rawSubCategories = parts.map((part) => part.sub_category);
		return sortByOrder(
			getUniqueAndSorted(rawSubCategories, DEFAULT_LOCALE),
			PART_CATEGORY_ORDER,
			DEFAULT_LOCALE,
		);
	}, [parts]);

	const getDropdownItems = useCallback(
		(item: NavItem): readonly NavDropdownItem[] | undefined => {
			if (item.dynamicSource === 'vehicles') {
				return uniqueVehicleCategories.map((categoryKey) => ({
					label: getCategoryLabel(
						categoryKey,
						VEHICLE_CATEGORY_NAMES as Record<VehicleCategoryKey, string>,
					),
					to: `/vehicles/${categoryKey}`,
				}));
			}

			if (item.dynamicSource === 'parts') {
				return uniquePartCategories.map((categoryKey) => ({
					label: getCategoryLabel(
						categoryKey,
						PART_CATEGORY_NAMES as Record<PartCategoryKey, string>,
					),
					to: `/parts/${categoryKey}`,
				}));
			}

			return item.children;
		},
		[uniquePartCategories, uniqueVehicleCategories],
	);

	useEffect(() => {
		window.localStorage.setItem(THEME_STORAGE_KEY, theme);
		syncBodyThemeClass(theme);

		if (theme !== THEME.SYSTEM) {
			return;
		}

		const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
		const handleSystemThemeChange = () => syncBodyThemeClass(THEME.SYSTEM);

		mediaQuery.addEventListener('change', handleSystemThemeChange);
		return () =>
			mediaQuery.removeEventListener('change', handleSystemThemeChange);
	}, [theme]);

	const getActiveNavClass = ({ isActive }: { isActive: boolean }) =>
		isActive
			? `${s('menu__link')} ${s('menu__link--active')}`
			: s('menu__link');

	const getActiveDropdownClass = ({ isActive }: { isActive: boolean }) =>
		isActive
			? `${s('dropdown-link')} ${s('dropdown-link--active')}`
			: s('dropdown-link');

	const handleMouseEnter = (dropdownKey: string) => {
		if (isMenuOpen || window.innerWidth <= DESKTOP_BREAKPOINT_PX) {
			return;
		}

		clearCloseTimeout();
		if (!pinnedDropdown) {
			setActiveDropdown(dropdownKey);
		}
	};

	const handleMouseLeave = (dropdownKey: string) => {
		if (isMenuOpen || window.innerWidth <= DESKTOP_BREAKPOINT_PX) {
			return;
		}

		if (pinnedDropdown === dropdownKey) {
			return;
		}

		clearCloseTimeout();
		closeTimeoutRef.current = setTimeout(() => {
			setActiveDropdown(null);
		}, DROPDOWN_CLOSE_DELAY_MS);
	};

	const handleDropdownClick = (dropdownKey: string) => {
		clearCloseTimeout();

		if (pinnedDropdown === dropdownKey) {
			setPinnedDropdown(null);
			setActiveDropdown(null);
			return;
		}

		setPinnedDropdown(dropdownKey);
		setActiveDropdown(dropdownKey);
	};

	const handleToggleMobileMenu = () => {
		const nextMenuState = !isMenuOpen;
		setIsMenuOpen(nextMenuState);
		setPinnedDropdown(null);

		if (!nextMenuState) {
			setActiveDropdown(null);
			return;
		}

		const activeSection = NAVIGATION_ITEMS.find((item) => {
			if (!item.key && !item.label) {
				return false;
			}
			const dropdownItems = getDropdownItems(item);
			return dropdownItems?.some((child) =>
				location.pathname.startsWith(child.to),
			);
		});

		const keyToOpen = activeSection
			? activeSection.key || activeSection.label
			: null;
		setActiveDropdown(keyToOpen);
		setPinnedDropdown(keyToOpen);
	};

	const handleSelectTheme = (nextTheme: ThemeType) => {
		setTheme(nextTheme);
		setActiveDropdown(null);
	};

	const ActiveThemeIcon =
		theme === THEME.LIGHT ? Sun : theme === THEME.DARK ? Moon : Monitor;

	const logoSrc = resolveImageSrc(LOGO_SRC);

	return (
		<header className={s('header')} ref={headerRef}>
			<div className="container">
				<div className={s('header__inner')}>
					<a className={s('logo')} href="/">
						<AppImage className={s('logo__picture')} src={logoSrc} alt="logo" />
					</a>

					<nav className={s('menu')}>
						<button
							className={s('menu__btn')}
							onClick={handleToggleMobileMenu}
							type="button"
							aria-label="Меню"
							aria-expanded={isMenuOpen}
						>
							{isMenuOpen ? <X size={24} /> : <Menu size={24} />}
						</button>

						<ul
							className={`${s('menu__list')} ${isMenuOpen ? s('menu__list--open') : ''}`}
						>
							{NAVIGATION_ITEMS.map((item) => {
								const itemKey = item.key || item.label || item.to || 'nav-item';

								if (item.to && !item.children && !item.dynamicSource) {
									return (
										<li className={s('menu__item')} key={itemKey}>
											<NavLink
												end={item.to === '/'}
												className={getActiveNavClass}
												to={item.to}
												onClick={closeAllMenus}
											>
												{item.label}
											</NavLink>
										</li>
									);
								}

								const dropdownKey = item.key || item.label;
								const isDropdownOpen =
									activeDropdown === dropdownKey ||
									pinnedDropdown === dropdownKey;

								const isItemActive =
									Boolean(
										item.basePath &&
											location.pathname.startsWith(item.basePath),
									) ||
									Boolean(item.to && location.pathname.startsWith(item.to));

								const dropdownItems = getDropdownItems(item);

								return (
									<li
										className={s('menu__item')}
										key={itemKey}
										onMouseEnter={() => handleMouseEnter(dropdownKey)}
										onMouseLeave={() => handleMouseLeave(dropdownKey)}
									>
										<button
											className={`${s('menu__dropdown-toggle')} ${
												isItemActive ? s('menu__link--active') : ''
											} ${isDropdownOpen ? s('menu__dropdown-toggle--open') : ''}`}
											onClick={() => handleDropdownClick(dropdownKey)}
											type="button"
											aria-expanded={isDropdownOpen}
										>
											{item.label}
											<span
												className={`${s('arrow')} ${isDropdownOpen ? s('open') : ''}`}
											/>
										</button>

										<div
											className={`${s('menu__dropdown')} ${
												isDropdownOpen ? s('menu__dropdown--open') : ''
											}`}
										>
											{dropdownItems?.map((child) => (
												<NavLink
													key={child.to}
													to={child.to}
													className={getActiveDropdownClass}
													onClick={closeAllMenus}
												>
													{child.label}
												</NavLink>
											))}
										</div>
									</li>
								);
							})}
						</ul>
					</nav>

					<ul className={s('actions')}>
						<li className={s('actions__item')}>
							<a href="/login" className={s('actions__link')} title="Логін">
								<CircleUserRound className={s('actions__icon')} size={24} />
							</a>
						</li>
						<li className={s('actions__item')}>
							<button type='button' className={s('actions__link')} title="Пошук">
								<Search className={s('actions__icon')} size={24} />
							</button>
						</li>
						<li className={s('actions__item')}>
							<a href="/favorites" className={s('actions__link')} title="Обрані">
								<Heart className={s('actions__icon')} size={24} />
							</a>
						</li>
						<li
							className={`${s('actions__item')} ${
								activeDropdown === 'theme' ? s('actions__item--open') : ''
							}`}
						>
							<button
								className={s('theme-toggle')}
								title="Змінити тему"
								onClick={() => {
									setIsMenuOpen(false);
									setPinnedDropdown(null);
									setActiveDropdown((prev) =>
										prev === 'theme' ? null : 'theme',
									);
								}}
								type="button"
								aria-expanded={activeDropdown === 'theme'}
							>
								<ActiveThemeIcon className={s('actions__icon')} size={24} />
							</button>

							{activeDropdown === 'theme' && (
								<div className={s('theme-toggle__popup')}>
									{THEME_OPTIONS.map(({ value, title, Icon }) => (
										<button
											key={value}
											className={`${s('theme-toggle__option')} ${
												theme === value ? s('theme-toggle__option--active') : ''
											}`}
											onClick={() => handleSelectTheme(value)}
											type="button"
											title={title}
										>
											<Icon size={24} />
										</button>
									))}
								</div>
							)}
						</li>
					</ul>

					<button className={s('header__add')} type="button">
						<Plus className={s('header__add-icon')} size={20} />
						<span>Додати оголошення</span>
					</button>
				</div>
			</div>
		</header>
	);
};
