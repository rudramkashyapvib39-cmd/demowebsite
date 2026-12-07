// Single place to edit the menu. Items with `children` become dropdowns.
export const navLinks = [
  { label: "Home", href: "/" },
  { label: "Staff", href: "/staff" },
  { label: "Services", href: "/services" },
  { label: "Registration", children: [
    { label: "New Registration", href: "/registration/new" },
    { label: "Existing Registration", href: "/registration/existing" },
    { label: "Login / Account", href: "/login" },
  ]},
  { label: "Visuals", children: [
    { label: "Equipment", href: "/equipment" },
    { label: "Activities", href: "/activities" },
  ]},
];
