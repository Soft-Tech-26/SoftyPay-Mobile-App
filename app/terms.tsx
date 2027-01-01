import { LegalScreen } from '@/components/LegalScreen';

export default function TermsPage() {
  return (
    <LegalScreen
      eyebrow="LEGAL"
      title="Terms and Conditions"
      updated="1 January 2027"
      intro="These terms explain the rules for using the Softypay wallet. By creating an account or using the app, you agree to them."
      sections={[
        {
          heading: '1. Your account',
          paragraphs: [
            'You must be at least 18 years old and provide accurate details — your name, phone number, email and a valid means of identification (BVN or NIN) when asked. You are responsible for keeping your password, payment PIN and device secure, and for every action taken through your account.',
          ],
        },
        {
          heading: '2. Your money',
          paragraphs: [
            'Money you add sits in your Softypay wallet until you send, spend or withdraw it. Transfers and bill payments are final once completed — always confirm the recipient before you send. If a payment fails, the amount is returned to your wallet.',
            'Withdrawals to your bank account are reviewed before processing. Suspicious activity can pause a withdrawal until we verify it is really you.',
          ],
        },
        {
          heading: '3. Fair use',
          paragraphs: [
            'Do not use Softypay for fraud, money laundering, or any illegal activity. We can limit, suspend or close accounts that break these terms or Nigerian law, and report unlawful activity to the authorities.',
          ],
        },
        {
          heading: '4. Fees and limits',
          paragraphs: [
            'We show any fee before you confirm a payment. Daily and single-transaction limits depend on your verification level and may change with notice inside the app.',
          ],
        },
        {
          heading: '5. Service availability',
          paragraphs: [
            'We work to keep Softypay available at all times, but maintenance, network faults or our payment partners can interrupt service. We are not liable for losses caused by events outside our reasonable control.',
          ],
        },
        {
          heading: '6. Closing your account',
          paragraphs: [
            'You can stop using Softypay at any time and withdraw any remaining balance first. We may also close accounts that have been inactive for a long period, after reasonable notice by email.',
          ],
        },
      ]}
    />
  );
}
