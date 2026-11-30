import React, { useState } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import { useDashboard } from '../hooks/useDashboard';
import { useTransactions } from '../hooks/useTransactions';
import { useCustomers } from '../hooks/useCustomers';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import VoiceControlButton from '../components/VoiceControlButton';
import TransactionModal from '../components/TransactionModal';
import { CreditCard, IndianRupee, Users, RefreshCw, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const { data, loading, error, refresh } = useDashboard();
  const { addTransaction } = useTransactions();
  const { customers, searchCustomers, getCustomerById } = useCustomers();

  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [pendingTransaction, setPendingTransaction] = useState<{
    type: 'credit' | 'payment';
    customerName: string;
    amount: number;
    description: string;
  } | null>(null);
  const [customerToLookup, setCustomerToLookup] = useState<string | null>(null);

  const handleTransactionDetected = (transaction: { type: 'credit' | 'payment'; customerName: string; amount: number; description: string }) => {
    setPendingTransaction(transaction);
    setShowTransactionModal(true);

    // Try to find the customer
    const foundCustomer = searchCustomers(transaction.customerName);
    if (foundCustomer && foundCustomer.length === 1) {
      setCustomerToLookup(foundCustomer[0].id);
    }
  };

  const handleConfirmTransaction = async (transactionData: { type: 'credit' | 'payment'; customerId: string; amount: number; description: string }) => {
    const { error } = await addTransaction({
      customer_id: transactionData.customerId,
      transaction_type: transactionData.type,
      amount: transactionData.amount,
      description: transactionData.description,
    });

    if (!error) {
      refresh();
    }

    setShowTransactionModal(false);
    setPendingTransaction(null);
  };

  // Voice recognition setup
  const {
    isListening,
    transcript,
    speaking,
    error: voiceError,
    permissionDenied,
    startListening,
    stopListening,
    reset: resetVoice,
  } = useVoiceRecognition({
    onTransactionDetected: handleTransactionDetected,
    onBalanceInquiry: (customerName) => {
      setCustomerToLookup(customerName);
      stopListening();
    },
    onCustomerInfoRequested: (customerName) => {
      setCustomerToLookup(customerName);
      stopListening();
    },
    onSummaryRequested: () => {
      stopListening();
    },
  });

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
        <p className="mt-4 text-gray-600">{t('dashboard')} loading...</p>
      </div>
    );
  }

  const today = new Date();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('dashboard')}
        </h1>
        <p className="text-sm text-gray-600">
          {t('today')} {format(today, 'dd MMMM yyyy')}
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-full">
              <IndianRupee className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">{t('total_outstanding')}</p>
              <p className="text-2xl font-bold text-gray-900">
                ₹ {data?.totalOutstanding.toLocaleString('en-IN') || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-full">
              <CreditCard className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">{t('today_payments')}</p>
              <p className="text-2xl font-bold text-gray-900">
                ₹ {data?.todayPayments.toLocaleString('en-IN') || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-full">
              <AlertCircle className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">{t('today_credits')}</p>
              <p className="text-2xl font-bold text-gray-900">
                ₹ {data?.todayCredits.toLocaleString('en-IN') || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-full">
              <Users className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">{t('customers_count')}</p>
              <p className="text-2xl font-bold text-gray-900">
                {data?.customerCount || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Voice Control Section */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="text-center">
          <VoiceControlButton
            isListening={isListening}
            isSpeaking={speaking}
            transcript={transcript}
            onStartListening={startListening}
            onStopListening={stopListening}
            error={voiceError ?? undefined}
            permissionDenied={permissionDenied || undefined}
            onReset={resetVoice}
          />
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">{t('recent_transactions')}</h3>
          <button
            onClick={refresh}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            <RefreshCw className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {data?.recentTransactions && data.recentTransactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ग्राहक</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">राशि</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">प्रकार</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">तारीख</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.recentTransactions.slice(0, 10).map((transaction) => {
                  const customer = customers.find(c => c.id === transaction.customer_id);
                  return (
                    <tr key={transaction.id}>
                      <td className="px-4 py-2 text-sm text-gray-900">{customer?.name || 'Unknown'}</td>
                      <td className="px-4 py-2 text-sm text-right text-gray-900">₹ {transaction.amount.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-2 text-sm">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          transaction.transaction_type === 'credit' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {transaction.transaction_type === 'credit' ? t('credit_type') : t('payment_type')}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-sm text-right text-gray-500">
                        {format(new Date(transaction.created_at), 'dd/MM/yyyy')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">{t('no_recent_transactions')}</p>
          </div>
        )}
      </div>

      {/* Customers with Dues */}
      {data?.customersWithDues && data.customersWithDues.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Customers with Dues</h3>
          <div className="space-y-3">
            {data.customersWithDues.map((customer) => (
              <div key={customer.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{customer.name}</p>
                  <p className="text-sm text-gray-500">Outstanding</p>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-red-600">₹ {customer.balance?.toLocaleString('en-IN') ?? 0}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transaction Modal */}
      <TransactionModal
        open={showTransactionModal}
        onClose={() => setShowTransactionModal(false)}
        transaction={{
          type: pendingTransaction?.type || 'credit',
          customerName: pendingTransaction?.customerName || '',
          amount: pendingTransaction?.amount || 0,
          description: pendingTransaction?.description || '',
          customer: customerToLookup ? getCustomerById(customerToLookup) : undefined,
        }}
        onConfirm={handleConfirmTransaction}
      />
    </div>
  );
};

export default Dashboard;