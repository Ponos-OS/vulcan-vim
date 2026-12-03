import './ui/styles.css';
import { startApp } from './app.ts';

const app = document.getElementById('app');
if (app) {
  void startApp(app);
}
