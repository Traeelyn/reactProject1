import React from 'react';
import { NavLink } from 'react-router-dom';
import '../css/Footer.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-section">
          <h4>Home</h4>
          <ul>
            <li>
              <NavLink to="/" className={({ isActive }) => isActive ? "active" : ""} end>
                Home
              </NavLink>
            </li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>Interviews</h4>
          <ul>
            <li>
              <NavLink to="/Interviews" className={({ isActive }) => isActive ? "active" : ""}>
                Interviews
              </NavLink>
            </li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>Questions</h4>
          <ul>
            <li>
              <NavLink to="/questions" className={({ isActive }) => isActive ? "active" : ""}>
                Questions
              </NavLink>
            </li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>Applicants</h4>
          <ul>
            <li>
              <NavLink to="/applicants" className={({ isActive }) => isActive ? "active" : ""}>
                Applicants
              </NavLink>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
