// Single place to edit the menu. Items with `children` become dropdowns.
export const navLinks = [
  { label: "Home", href: "/" },
  { label: "Staff", href: "/staff" },
  { label: "Services", href: "/services" },
  { label: "Registration", href: "/registration" },
  { label: "Visuals", children: [
    { label: "Equipment", href: "/equipment" },
    { label: "Activities", href: "/activities" },
  ]},
  { label: "Admin", href: "/admin" },
];
