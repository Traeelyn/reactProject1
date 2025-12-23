import React from "react";
import { NavLink } from "react-router-dom";
import 'bootstrap/dist/css/bootstrap.min.css';
import "../css/Header.css";

function Header() {
  return (
    <header className="header">
     <nav className="navbar navbar-expand-lg">
      <ul className="navbar-nav rounded-pill px-4 py-3">
        <li className="nav-item">
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`} end>
            Home
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/Interviews" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Interviews
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/questions" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Questions
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/applicants" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Applicants
          </NavLink>
        </li>
      </ul>
    </nav>

    </header>
  );
}

export default Header;


