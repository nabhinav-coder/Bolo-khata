import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import type { Transaction, Customer } from '../types';
import { useCustomers } from '../hooks/useCustomers';
import { useTransactions } from '../hooks/useTransactions';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import VoiceControlButton from '../components/VoiceControlButton';
import TransactionModal from '../components/TransactionModal';
import { ArrowLeft, IndianRupee, Share2, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useTranslation } from '../contexts/TranslationContext';

interface PendingTransaction {
  type: 'credit' | 'payment';
  customerName: string;
  amount: number;
  description: string;
}

const CustomerLedger: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const { getCustomerById, getTransactionsForCustomer } = useCustomers();
  const { addTransaction } = useTransactions();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [pendingTransaction, setPendingTransaction] = useState<PendingTransaction | null>(null);
  const [summary, setSummary] = useState({ totalCredit: 0, totalPayment: 0, balance: 0 });

  const [voiceTransaction, setVoiceTransaction] = useState<PendingTransaction | null>(null);
  const {
    isListening,
    transcript,
    speaking,
    error: voiceError,
    startListening,
    stopListening,
    reset: resetVoice,
  } = useVoiceRecognition({
    onTransactionDetected: (t) => setVoiceTransaction(t as PendingTransaction),
    onBalanceInquiry: () => {},
    onCustomerInfoRequested: () => {},
    onSummaryRequested: () => {},
  });

  useEffect(() => {
    if (id) {
      loadCustomerData(id);
    }
  }, [id]);

  useEffect(() => {
    if (voiceTransaction) {
      setPendingTransaction(voiceTransaction);
      setShowTransactionModal(true);
      setVoiceTransaction(null);
      stopListening();
    }
  }, [voiceTransaction, stopListening]);

  const loadCustomerData = async (customerId: string) => {
    setLoading(true);

    const cust = getCustomerById(customerId);
    const trans = await getTransactionsForCustomer(customerId);

    const totalCredit = trans.filter(t => t.transaction_type === 'credit').reduce((sum, t) => sum + t.amount, 0);
    const totalPayment = trans.filter(t => t.transaction_type === 'payment').reduce((sum, t) => sum + t.amount, 0);
    const balance = totalCredit - totalPayment;

    setCustomer(cust ?? null);
    setTransactions(trans);
    setSummary({ totalCredit, totalPayment, balance });
    setLoading(false);
  };

  const handleConfirmTransaction = async (transactionData: { type: 'credit' | 'payment'; customerId: string; amount: number; description: string }) => {
    const { error } = await addTransaction({
      customer_id: transactionData.customerId,
      transaction_type: transactionData.type,
      amount: transactionData.amount,
      description: transactionData.description,
    });

    if (!error) {
      loadCustomerData(id!);
    }

    setShowTransactionModal(false);
    setPendingTransaction(null);
  };

  const handleDeleteTransaction = async (transactionId: string) => {
    if (!window.confirm('क्या आप इस transactions को हटाना चाहते हैं?')) return;

    const transaction = transactions.find(t => t.id === transactionId);
    if (!transaction) return;

    const oppositeType: 'credit' | 'payment' = transaction.transaction_type === 'credit' ? 'payment' : 'credit';

    await handleAddTransaction({
      type: oppositeType,
      customerName: customer?.name || '',
      amount: transaction.amount,
      description: `${transaction.description} का सुधार`,
      customerId: transaction.customer_id,
      isCorrection: true,
      correctionOf: transaction.id,
    });
  };

  const handleAddTransaction = async (data: {
    type: 'credit' | 'payment';
    customerName: string;
    amount: number;
    description: string;
    customerId: string;
    isCorrection?: boolean;
    correctionOf?: string;
  }) => {
    const { error } = await addTransaction({
      customer_id: data.customerId,
      transaction_type: data.type,
      amount: data.amount,
      description: data.description,
      correction_of: data.correctionOf || null,
    });

    if (!error) {
      loadCustomerData(id!);
    }
  };

  const exportToWhatsApp = () => {
    if (!customer) return;

    const message = `
*${customer.name}* का खाता सारांश

उधार (कुल): ₹${summary.totalCredit.toLocaleString('en-IN')}
देय (कुल): ₹${summary.totalPayment.toLocaleString('en-IN')}
बाकी बाकी: ₹${summary.balance.toLocaleString('en-IN')}

Date: ${format(new Date(), 'dd/MM/yyyy')}

- BoloKhata app
`;

    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading ledger...</p>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Customer not found</p>
        <Link to="/customers" className="mt-4 inline-block text-primary-600 hover:underline">
          Back to customers
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <Link
            to="/"
            className="p-2 rounded-lg hover:bg-gray-100 mr-2"
          >
            <ArrowLeft className="h-5 w-5 text-gray-500" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{customer.name}</h1>
            <p className="text-sm text-gray-600">Digital Ledger</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">{t('total_credit')}</p>
            <p className="text-2xl font-bold text-green-600">₹ {summary.totalCredit.toLocaleString('en-IN')}</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">{t('total_payment')}</p>
            <p className="text-2xl font-bold text-blue-600">₹ {summary.totalPayment.toLocaleString('en-IN')}</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">{t('current_balance')}</p>
            <p className={`text-2xl font-bold ${summary.balance >= 0 ? 'text-red-600' : 'text-green-600'}`}>
              ₹ {Math.abs(summary.balance).toLocaleString('en-IN')}
              {summary.balance >= 0 ? t('on_credit') : t('on_payment')}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('voice_transactions')}</h3>

        <VoiceControlButton
          isListening={isListening}
          isSpeaking={speaking}
          transcript={transcript}
          onStartListening={startListening}
          onStopListening={stopListening}
          error={voiceError ?? undefined}
          onReset={resetVoice}
        />

        <div className="mt-4 text-center">
          <p className="text-sm text-gray-500">{t('voice_instructions')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => {
            setPendingTransaction({ type: 'credit', customerName: customer.name, amount: 0, description: `${customer.name} का उधार` });
            setShowTransactionModal(true);
          }}
          className="flex items-center justify-center px-4 py-3 border-2 border-dashed border-green-300 rounded-lg hover:border-green-400"
        >
          <IndianRupee className="h-5 w-5 mr-2 text-green-600" />
          <span>{t('add_credit')}</span>
        </button>

        <button
          onClick={() => {
            setPendingTransaction({ type: 'payment', customerName: customer.name, amount: 0, description: `${customer.name} का भुगतान` });
            setShowTransactionModal(true);
          }}
          className="flex items-center justify-center px-4 py-3 border-2 border-dashed border-blue-300 rounded-lg hover:border-blue-400"
        >
          <IndianRupee className="h-5 w-5 mr-2 text-blue-600" />
          <span>{t('record_payment_trans')}</span>
        </button>

        <button
          onClick={exportToWhatsApp}
          className="flex items-center justify-center px-4 py-3 border-2 border-dashed border-purple-300 rounded-lg hover:border-purple-400"
        >
          <Share2 className="h-5 w-5 mr-2 text-purple-600" />
          <span>{t('share_whatsapp')}</span>
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Transaction History</h3>
          <span className="text-sm text-gray-500">{transactions.length} transactions</span>
        </div>

        {transactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                  <th className="px-4 py-2 text-right w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="px-4 py-2 text-sm text-gray-900">
                      {format(new Date(transaction.created_at), 'dd/MM/yyyy')}
                    </td>
                    <td className="px-4 py-2 text-sm">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        transaction.transaction_type === 'credit' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {transaction.transaction_type === 'credit' ? t('credit_type') : t('payment_type')}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-sm text-right text-gray-900">₹ {transaction.amount.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">{transaction.description}</td>
                    <td className="px-4 py-2">
                      <button
                        onClick={() => handleDeleteTransaction(transaction.id)}
                        className="p-1 text-red-600 hover:text-red-800"
                        title="Undo/Clear"
                      >
                        <AlertCircle className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">{t('no_transactions')}</p>
          </div>
        )}
      </div>

      <TransactionModal
        open={showTransactionModal}
        onClose={() => setShowTransactionModal(false)}
        transaction={{
          type: pendingTransaction?.type || 'credit',
          customerName: pendingTransaction?.customerName || '',
          amount: pendingTransaction?.amount || 0,
          description: pendingTransaction?.description || '',
          customer,
        }}
        onConfirm={handleConfirmTransaction}
      />
    </div>
  );
};

export default CustomerLedger;