import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Shield, Mail, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer-wrapper">
      <div className="container footer-container">
        <div className="footer-col brand-col">
          <div className="footer-brand">
            <span className="brand-crest-sm">KNUST</span>
            <strong>FindIt</strong>
          </div>
          <p className="footer-desc">
            The official campus lost-and-found registry for Kwame Nkrumah University of Science and Technology.
            Reuniting KNUST students and staff with their missing valuables.
          </p>
          <div className="footer-contact-item">
            <MapPin size={16} />
            <span>KNUST Campus, Kumasi, Ashanti Region, Ghana</span>
          </div>
        </div>

        <div className="footer-col">
          <h4 className="footer-heading">Quick Links</h4>
          <ul className="footer-links">
            <li><Link to="/browse?type=lost">Reported Lost Items</Link></li>
            <li><Link to="/browse?type=found">Found Items on Campus</Link></li>
            <li><Link to="/post">Submit New Item Report</Link></li>
            <li><Link to="/activity">Track My Claims & Matches</Link></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4 className="footer-heading">Campus Drop-off Points</h4>
          <ul className="footer-links text-muted">
            <li>KNUST Main Security Directorate (Near Commercial Area)</li>
            <li>SRC Welfare Office (Union Building, 1st Floor)</li>
            <li>Main Library Front Circulation Desk</li>
            <li>Hall Porter Lodges (Unity, Independence, Africa, Queens)</li>
          </ul>
        </div>

        <div className="footer-col">
          <h4 className="footer-heading">Emergency / Hotlines</h4>
          <div className="footer-contact-item">
            <Phone size={16} />
            <span>Security Control: +233 32 206 0000</span>
          </div>
          <div className="footer-contact-item">
            <Shield size={16} />
            <span>SRC Welfare Desk: +233 20 888 9900</span>
          </div>
          <div className="footer-contact-item">
            <Mail size={16} />
            <span>findit@knust.edu.gh</span>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>© 2026/2027 KNUST FindIt Project. Developed by Team FindIt.</p>
          <p className="footer-disclaimer">
            All claims subject to physical proof verification at designated campus security checkpoints.
          </p>
        </div>
      </div>
    </footer>
  );
}

