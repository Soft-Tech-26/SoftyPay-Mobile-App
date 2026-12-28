import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowDownLeft, ArrowUpRight, Bell, CalendarDays, ChevronRight, Search, SlidersHorizontal, WalletCards } from 'lucide-react-native';
import { colors, radii } from '@/constants/theme';
import { fetchRecentTransactions, formatNaira, formatTransactionTime, transactionSubtitle, transactionTitle, type TransactionRow } from '@/lib/money';

const filters = ['All', 'Received', 'Sent', 'Funding'] as const;
type Filter = (typeof filters)[number];

export default function ActivityScreen() {
  const [filter, setFilter] = useState<Filter>('All');
  const [query, setQuery] = useState('');
  const [allTransactions, setAllTransactions] = useState<TransactionRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let cancelled = false;
    fetchRecentTransactions(50).then((rows) => {
      if (!cancelled) {
        setAllTransactions(rows ?? []);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => (allTransactions ?? []).filter((transaction) => {
    const haystack = `${transactionTitle(transaction)} ${transactionSubtitle(transaction)}`.toLowerCase();
    const matchesQuery = haystack.includes(query.toLowerCase());
    if (filter === 'All') return matchesQuery;
    if (filter === 'Received') return matchesQuery && (transaction.type === 'funding' || transaction.type === 'transfer_in');
    if (filter === 'Sent') return matchesQuery && transaction.type === 'transfer_out';
    return matchesQuery && transaction.type === 'funding';
  }), [allTransactions, filter, query]);

  const monthTotal = useMemo(() => (allTransactions ?? [])
    .filter((transaction) => new Date(transaction.created_at).getMonth() === new Date().getMonth())
    .reduce((sum, transaction) => sum + (transaction.type === 'transfer_out' ? -transaction.amount : transaction.amount), 0),
    [allTransactions]);

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}><View><Text style={styles.eyebrow}>YOUR MONEY TRAIL</Text><Text style={styles.title}>Activity</Text></View><View style={styles.iconButton}><Bell color={colors.neutral[900]} size={20} /><View style={styles.dot} /></View></View>
        <View style={styles.summary}><View><Text style={styles.summaryLabel}>This month</Text><Text style={styles.summaryValue}>{allTransactions === null ? '…' : formatNaira(monthTotal)}</Text></View><View style={styles.summaryRight}><Text style={styles.summaryLabel}>Transactions</Text><Text style={styles.summaryValueSmall}>{allTransactions === null ? '…' : String(allTransactions.length)}</Text></View></View>
        <View style={styles.searchRow}><View style={styles.searchBox}><Search color={colors.neutral[400]} size={18} /><TextInput onChangeText={setQuery} placeholder="Search activity" placeholderTextColor={colors.neutral[400]} style={styles.searchInput} value={query} /></View><View style={styles.filterButton}><SlidersHorizontal color={colors.primary[500]} size={19} /></View></View>
        <ScrollView contentContainerStyle={styles.filters} horizontal showsHorizontalScrollIndicator={false}>{filters.map((item) => <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filterPill, filter === item && styles.filterPillActive]}><Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</Text></Pressable>)}</ScrollView>
        <View style={styles.dateRow}><CalendarDays color={colors.neutral[500]} size={16} /><Text style={styles.dateText}>{new Date().toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })}</Text></View>
        <View style={styles.list}>{loading ? <Text style={styles.listNote}>Loading your activity…</Text> : filtered.length ? filtered.map((transaction) => <ActivityRow key={transaction.id} transaction={transaction} />) : <View style={styles.empty}><WalletCards color={colors.primary[300]} size={34} /><Text style={styles.emptyTitle}>Nothing here yet</Text><Text style={styles.emptyCopy}>Fund your wallet or send your first payment.</Text></View>}</View>
      </ScrollView>
    </View>
  );
}

type ActivityRowProps = { transaction: TransactionRow };
function ActivityRow({ transaction }: ActivityRowProps) {
  const incoming = transaction.type === 'funding' || transaction.type === 'transfer_in';
  const failed = transaction.status === 'failed';
  return <View style={styles.row}><View style={[styles.rowIcon, incoming ? styles.received : styles.sent]}>{incoming ? <ArrowDownLeft color={colors.success[500]} size={18} /> : <ArrowUpRight color={colors.primary[500]} size={18} />}</View><View style={styles.rowCopy}><Text style={styles.rowTitle}>{transactionTitle(transaction)}</Text><Text style={styles.rowSub}>{transactionSubtitle(transaction)}</Text><Text style={styles.rowTime}>{formatTransactionTime(transaction.created_at)}</Text></View><View style={styles.rowAmount}><Text style={[styles.amount, incoming ? styles.positive : styles.negative]}>{incoming ? '+' : '-'}{formatNaira(transaction.amount)}</Text><Text style={[styles.status, (transaction.status === 'pending' || failed) && styles.pending]}>{transaction.status === 'pending' ? 'Pending' : failed ? 'Failed' : 'Successful'}</Text></View></View>;
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingBottom: 108, paddingHorizontal: 20, paddingTop: 21 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  eyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 30, fontWeight: '800', letterSpacing: -1.1, marginTop: 5 },
  iconButton: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', position: 'relative', width: 40 },
  dot: { backgroundColor: colors.error[500], borderColor: colors.neutral[0], borderRadius: 4, borderWidth: 2, height: 9, position: 'absolute', right: 8, top: 8, width: 9 },
  summary: { alignItems: 'center', backgroundColor: colors.neutral[900], borderRadius: radii.lg, flexDirection: 'row', justifyContent: 'space-between', marginTop: 23, padding: 20 },
  summaryLabel: { color: colors.neutral[400], fontFamily: 'System', fontSize: 11, fontWeight: '600' },
  summaryValue: { color: colors.neutral[0], fontFamily: 'System', fontSize: 23, fontWeight: '800', marginTop: 7 },
  summaryRight: { alignItems: 'flex-end' },
  summaryValueSmall: { color: colors.secondary[400], fontFamily: 'System', fontSize: 23, fontWeight: '800', marginTop: 7 },
  searchRow: { alignItems: 'center', flexDirection: 'row', gap: 9, marginTop: 20 },
  searchBox: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flex: 1, flexDirection: 'row', gap: 9, minHeight: 49, paddingHorizontal: 13 },
  searchInput: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 13 },
  filterButton: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.md, height: 49, justifyContent: 'center', width: 49 },
  filters: { gap: 8, paddingVertical: 17 },
  filterPill: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.pill, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 9 },
  filterPillActive: { backgroundColor: colors.primary[500], borderColor: colors.primary[500] },
  filterText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, fontWeight: '700' },
  filterTextActive: { color: colors.neutral[0] },
  dateRow: { alignItems: 'center', flexDirection: 'row', marginBottom: 11, marginTop: 3 },
  dateText: { color: colors.neutral[700], fontFamily: 'System', fontSize: 12, fontWeight: '700', marginLeft: 7 },
  dateButton: { alignItems: 'center', flexDirection: 'row', marginLeft: 'auto' },
  dateButtonText: { color: colors.primary[500], fontFamily: 'System', fontSize: 11, fontWeight: '700', marginRight: 3 },
  list: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 13 },
  listNote: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, paddingVertical: 18 },
  row: { alignItems: 'center', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', minHeight: 91, paddingVertical: 12 },
  rowIcon: { alignItems: 'center', borderRadius: 14, height: 40, justifyContent: 'center', marginRight: 12, width: 40 },
  received: { backgroundColor: colors.success[50] },
  sent: { backgroundColor: colors.primary[50] },
  rowCopy: { flex: 1 },
  rowTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  rowSub: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 4 },
  rowTime: { color: colors.neutral[400], fontFamily: 'System', fontSize: 9, marginTop: 5 },
  rowAmount: { alignItems: 'flex-end' },
  amount: { fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  positive: { color: colors.success[700] },
  negative: { color: colors.neutral[900] },
  status: { color: colors.success[500], fontFamily: 'System', fontSize: 9, fontWeight: '700', marginTop: 5 },
  pending: { color: colors.warning[700] },
  empty: { alignItems: 'center', paddingVertical: 48 },
  emptyTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 15, fontWeight: '800', marginTop: 12 },
  emptyCopy: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, marginTop: 5 },
});
