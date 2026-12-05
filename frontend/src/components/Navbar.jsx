import { NavLink } from "react-router-dom";

const links = [
  ["/", "Home"],
  ["/catalog", "Products"],
  ["/about", "About"],
  ["/branches", "Branches"],
  ["/cart", "Cart"],
  ["/checkout", "Checkout"],
  ["/orders", "Order requests"]
];

export default function Navbar() {
  return (
    <>
      <div className="top">
        <span>Matina Aplaya, Davao City</span>
        <span>09561506729</span>
        <span>Facebook: Borgs Motor Parts</span>
      </div>
      <nav>
        <div className="navin">
          <img src="/logo.png" alt="Borgs Motorcycle Parts & Accessories" />
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end className="tab">
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  );
}
