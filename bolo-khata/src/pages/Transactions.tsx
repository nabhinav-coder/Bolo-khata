import React, { useState, useEffect, useCallback } from 'react';
import type { Transaction } from '../types';
import { useTransactions } from '../hooks/useTransactions';
import { useCustomers } from '../hooks/useCustomers';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import VoiceControlButton from '../components/VoiceControlButton';
import TransactionModal from '../components/TransactionModal';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useTranslation } from '../contexts/TranslationContext';

interface PendingTransaction {
  type: 'credit' | 'payment';
  customerName: string;
  amount: number;
  description: string;
  customerId?: string;
}

const Transactions: React.FC = () => {
  const { t } = useTranslation();
  const { getTransactions, error } = useTransactions();
  const { customers, searchCustomers } = useCustomers();

  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'credit' | 'payment'>('all');

  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [pendingTransaction, setPendingTransaction] = useState<PendingTransaction | null>(null);

  const [voiceTransaction, setVoiceTransaction] = useState<PendingTransaction | null>(null);

  const loadTransactions = useCallback(async () => {
    const params: { search?: string } = {};
    if (searchTerm) params.search = searchTerm;

    const trans = await getTransactions(params);
    setTransactions(trans);
  }, [getTransactions, searchTerm]);

  useEffect(() => {
    loadTransactions();
  }, []);

  const handleTransactionDetected = useCallback((transaction: { type: 'credit' | 'payment'; customerName: string; amount: number; description: string }) => {
    const foundCustomers = searchCustomers(transaction.customerName);
    if (foundCustomers.length === 0) {
      alert(t('customer_not_found').replace('{{name}}', transaction.customerName));
      return;
    }

    setPendingTransaction({
      ...transaction,
      customerId: foundCustomers[0].id,
    });
    setShowTransactionModal(true);
  }, [searchCustomers]);

  const handleConfirmTransaction = useCallback(async (_transactionData: { type: 'credit' | 'payment'; customerId: string; amount: number; description: string }) => {
    await loadTransactions();
    setShowTransactionModal(false);
    setPendingTransaction(null);
  }, [loadTransactions]);

  const {
    isListening,
    transcript,
    speaking,
    error: voiceError,
    startListening,
    stopListening,
    reset: resetVoice,
  } = useVoiceRecognition({
    onTransactionDetected: handleTransactionDetected,
    onBalanceInquiry: () => {},
    onCustomerInfoRequested: () => {},
    onSummaryRequested: () => {},
  });

  useEffect(() => {
    if (voiceTransaction) {
      setPendingTransaction(voiceTransaction);
      setShowTransactionModal(true);
      setVoiceTransaction(null);
      stopListening();
    }
  }, [voiceTransaction, stopListening]);

  // Apply filters
  const filteredTransactions = transactions.filter(t => {
    if (typeFilter !== 'all' && t.transaction_type !== typeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('transactions_page')}</h1>
        <p className="text-sm text-gray-600">{t('all_transactions')}</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder={t('search_transactions')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="all">{t('all_types')}</option>
              <option value="credit">{t('credit_type')}</option>
              <option value="payment">{t('payment_type')}</option>
            </select>

            <button
              onClick={loadTransactions}
              className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100"
            >
              <RefreshCw className="h-5 w-5 text-gray-500" />
            </button>
          </div>
        </div>
      </div>

      {/* Voice Controls */}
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

      {/* Transactions List */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {filteredTransactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredTransactions.map((transaction) => {
                  const customer = customers.find(c => c.id === transaction.customer_id);
                  return (
                    <tr key={transaction.id}>
                      <td className="px-4 py-2 text-sm text-gray-900 whitespace-nowrap">
                        {format(new Date(transaction.created_at), 'dd/MM/yyyy')}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-900 whitespace-nowrap">{customer?.name || 'अज्ञात'}</td>
                      <td className="px-4 py-2 text-sm whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          transaction.transaction_type === 'credit' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {transaction.transaction_type === 'credit' ? t('credit_type') : t('payment_type')}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-sm text-right text-gray-900 whitespace-nowrap">
                        ₹ {transaction.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-700">{transaction.description}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">{t('no_transactions')}</p>
          </div>
        )}
      </div>

      {/* Transaction Modal */}
      <TransactionModal
        open={showTransactionModal}
        onClose={() => setShowTransactionModal(false)}
        transaction={{
          type: pendingTransaction?.type || 'credit',
          customerName: pendingTransaction?.customerName || '',
          amount: pendingTransaction?.amount || 0,
          description: pendingTransaction?.description || '',
          customerId: pendingTransaction?.customerId,
        }}
        onConfirm={handleConfirmTransaction}
      />
    </div>
  );
};

export default Transactions;