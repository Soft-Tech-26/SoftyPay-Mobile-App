export type Transaction = {
  id: string;
  title: string;
  subtitle: string;
  amount: string;
  direction: 'in' | 'out';
  status: 'Completed' | 'Pending';
  time: string;
};

export const transactions: Transaction[] = [
  {
    id: '1',
    title: 'Payment received',
    subtitle: 'From Chinedu Okafor',
    amount: '+₦8,500.00',
    direction: 'in',
    status: 'Completed',
    time: 'Today, 10:42 AM',
  },
  {
    id: '2',
    title: 'Transfer to Aisha Bello',
    subtitle: 'Wallet transfer',
    amount: '-₦2,000.00',
    direction: 'out',
    status: 'Completed',
    time: 'Yesterday, 6:18 PM',
  },
  {
    id: '3',
    title: 'Wallet funded',
    subtitle: 'Bank transfer',
    amount: '+₦25,000.00',
    direction: 'in',
    status: 'Completed',
    time: 'Aug 24, 2:05 PM',
  },
  {
    id: '4',
    title: 'Ride payment',
    subtitle: 'To David Driver',
    amount: '-₦1,500.00',
    direction: 'out',
    status: 'Pending',
    time: 'Aug 23, 9:31 AM',
  },
];

export const quickActions = [
  { label: 'Scan & Pay', icon: 'scan' },
  { label: 'Send Money', icon: 'send' },
  { label: 'Receive', icon: 'receive' },
  { label: 'Add Money', icon: 'plus' },
] as const;
