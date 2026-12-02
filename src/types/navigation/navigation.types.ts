export interface NavDropdownItem {
  to: string;
  label: string;
}

export interface NavItem {
  key?: string;
  to?: string;
  label: string;
  basePath?: string;
  children?: readonly NavDropdownItem[];
  dynamicSource?: string;
}
