import {
  Activity,
  BookOpen,
  Crosshair,
  Gauge,
  Handshake,
  History,
  Home,
  Info,
  Settings,
  ShieldCheck,
  Sliders,
  Thermometer,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import { PageId } from '../types';

export interface NavItem {
  id: PageId;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  section: 'main' | 'tools' | 'system';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Início', shortLabel: 'Início', icon: Home, section: 'main' },
  { id: 'optimizer', label: 'Otimização', shortLabel: 'Otimizar', icon: ShieldCheck, section: 'main' },
  { id: 'antilag', label: 'Anti-Lag', shortLabel: 'Anti-Lag', icon: Activity, section: 'main' },
  { id: 'gpucooler', label: 'GPU Cooler', shortLabel: 'GPU', icon: Thermometer, section: 'main' },
  { id: 'ping', label: 'Ping Test', shortLabel: 'Ping', icon: Wifi, section: 'main' },
  { id: 'fps', label: 'FPS Monitor', shortLabel: 'FPS', icon: Gauge, section: 'main' },
  { id: 'aim', label: 'Calibrar Mira', shortLabel: 'Mira', icon: Crosshair, section: 'tools' },
  { id: 'sensi', label: 'Gerador de Sensi', shortLabel: 'Sensi', icon: Sliders, section: 'tools' },
  { id: 'precision', label: 'Precisão', shortLabel: 'Guia', icon: BookOpen, section: 'tools' },
  { id: 'history', label: 'Histórico', shortLabel: 'Histórico', icon: History, section: 'system' },
  { id: 'partners', label: 'Parcerias', shortLabel: 'Parceria', icon: Handshake, section: 'system' },
  { id: 'settings', label: 'Configurações', shortLabel: 'Config.', icon: Settings, section: 'system' },
  { id: 'about', label: 'Sobre', shortLabel: 'Sobre', icon: Info, section: 'system' },
];
