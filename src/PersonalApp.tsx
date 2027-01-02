import { useEffect, useState } from 'react';
import { ArrowUpRight, Shirt, Wallet } from 'lucide-react';
import WardrobeApp from './App';
import ExpenseApp from './features/expenses/ExpenseApp';
import DataTools from './components/DataTools';
import './personal.css';

type Module = 'home' | 'wardrobe' | 'expenses';
const route = (): Module => location.hash === '#/expenses' ? 'expenses' : location.hash === '#/wardrobe' ? 'wardrobe' : 'home';
export default function PersonalApp() {
  const [module, setModule] = useState<Module>(route);
  useEffect(() => { const change = () => setModule(route()); addEventListener('hashchange', change); return () => removeEventListener('hashchange', change); }, []);
  const go = (next: Module) => { location.hash = next === 'home' ? '/' : `/${next}`; setModule(next); };
  if (module === 'wardrobe') return <WardrobeApp onHome={() => go('home')}/>;
  if (module === 'expenses') return <ExpenseApp onHome={() => go('home')}/>;
  return <main className="personal-home">
    <header><span className="personal-mark">v</span><span>vvr personal app</span></header>
    <section aria-labelledby="modules-title"><h1 id="modules-title">Your apps</h1><div className="personal-modules">
      <button className="personal-module wardrobe-module" onClick={() => go('wardrobe')}><span className="module-symbol"><Shirt size={30}/></span><ArrowUpRight className="module-arrow"/><h2>vvr Wardrobe</h2><p>Guidance, measurements, wishlist & outfits</p><span>Open Wardrobe <ArrowUpRight size={17}/></span></button>
      <button className="personal-module expense-module" onClick={() => go('expenses')}><span className="module-symbol"><Wallet size={30}/></span><ArrowUpRight className="module-arrow"/><h2>vvr Expense Tracker</h2><p>Expenses, categories & spending overview</p><span>Open Expense Tracker <ArrowUpRight size={17}/></span></button>
    </div></section>
    <section className="personal-backup"><h2>Backup & restore</h2><p>Includes Wardrobe and Expense Tracker.</p><DataTools/></section>
  </main>;
}
