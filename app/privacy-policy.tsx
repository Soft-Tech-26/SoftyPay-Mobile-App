import { LegalScreen } from '@/components/LegalScreen';

export default function PrivacyPolicyPage() {
  return (
    <LegalScreen
      eyebrow="LEGAL"
      title="Privacy Policy"
      updated="1 January 2027"
      intro="Your privacy matters. This policy explains what data Softypay collects, why we need it, and how it is protected."
      sections={[
        {
          heading: 'What we collect',
          paragraphs: [
            'Account details you give us: your name, email, phone number, gender, date of birth and address when you add them to your profile.',
            'Identity details required by regulation: your BVN or NIN and your bank account number, used only to verify who you are and issue your personal Softypay account number.',
            'Transaction records: the payments, transfers, withdrawals and bill payments you make, so your history stays accurate.',
            'Device and security data: which devices sign in to your wallet, and fingerprint settings — your fingerprint itself never leaves your phone.',
          ],
        },
        {
          heading: 'How we use it',
          paragraphs: [
            'To run your wallet: moving money, showing your history, sending receipts and alerts, and preventing fraud. To meet Nigerian legal obligations, including identity verification and record keeping.',
            'We do not sell your personal data, and we do not share it with advertisers.',
          ],
        },
        {
          heading: 'Who processes your data',
          paragraphs: [
            'Payments infrastructure is provided by Paystack, which receives only the details needed to verify your identity and assign your account. Data is stored on Supabase infrastructure with encryption in transit and at rest. Access inside Softypay is limited to what each task requires.',
          ],
        },
        {
          heading: 'Your choices',
          paragraphs: [
            'You can update your profile details any time in the app, remove devices from Device Management, and turn off fingerprint login. To request a copy or deletion of your data, contact support@softypay.app — we respond within 30 days.',
          ],
        },
        {
          heading: 'Security alerts',
          paragraphs: [
            'We notify you inside the app whenever a new device signs in, so you always know when someone touches your account.',
          ],
        },
      ]}
    />
  );
}
