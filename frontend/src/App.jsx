import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './components/Toast';
import { RouterRoot } from './routes/AppRouter';
import { MotionConfig } from 'framer-motion';

export default function App() {
  return <MotionConfig reducedMotion="user"><AuthProvider><ToastProvider><CartProvider><RouterRoot /></CartProvider></ToastProvider></AuthProvider></MotionConfig>;
}
