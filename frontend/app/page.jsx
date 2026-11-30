import Header from './_components/Header';
import Hero from './_components/Hero';
import Trips from './viajes/Trips';
import Dashboard from './dashboard/Dashboard';
import Account from './(auth)/Account';
import Booking from './viajes/_components/Booking';
import Interactions from './_components/Interactions';

export default function Page() {
  return (
    <>
      <Header />
      <main id="inicio">
        <Hero />
        <div className="wrap content">
          <Trips />
          <Dashboard />
        </div>
      </main>
      <Account />
      <Booking />
      <Interactions />
    </>
  );
}
