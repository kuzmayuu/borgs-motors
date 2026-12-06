import { Link } from "react-router-dom";

export default function About() {
  return (
    <main className="page narrow">
      <h1 className="page-title">About Borgs Motorcycle</h1>
      <p>Borgs Motorcycle Parts &amp; Accessories is a motorcycle parts shop in Matina Aplaya, Davao City. We supply parts and accessories for Honda, Kawasaki, Yamaha, Suzuki, Motorstar, Rusi, Kymco, SYM, MV Agusta, TVS, KTM and Bajaj motorcycles.</p>
      <h2 className="cat-title">What we do</h2>
      <ul className="plain">
        <li>Motorcycle parts and accessories: tires, rims, oils, lights, brakes, exhaust, mirrors and more</li>
        <li>Motorcycle repairs</li>
        <li>Reconditioning and overhaul</li>
      </ul>
      <h2 className="cat-title">Our promise</h2>
      <p>Sporty, bold, fast and dependable. <strong>Ride stronger. Gear up. Ride on.</strong></p>
      <h2 className="cat-title">Contact</h2>
      <p>📍 Matina Aplaya, Davao City<br />📞 09561506729<br />Facebook: Borgs Motor Parts</p>
      <p><Link className="btn" to="/branches">See our branches</Link> <Link className="btn ghost" to="/products">Shop products</Link></p>
    </main>
  );
}
