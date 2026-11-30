import React from 'react';
import { X, Check, AlertCircle } from 'lucide-react';
import type { Customer } from '../types';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  transaction: {
    type: 'credit' | 'payment';
    customerName: string;
    amount: number;
    description: string;
    customer?: Customer | null;
    customerId?: string;
  };
  onConfirm: (transaction: { type: 'credit' | 'payment'; customerId: string; amount: number; description: string }) => void;
}

const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  onClose,
  transaction,
  onConfirm,
}) => {
  if (!open) return null;

  const handleConfirm = () => {
    const customerId = transaction.customerId || transaction.customer?.id;
    if (customerId) {
      onConfirm({
        type: transaction.type,
        customerId,
        amount: transaction.amount,
        description: transaction.description,
      });
    }
    onClose();
  };

  const handleCancel = () => {
    onClose();
  };

  const balance = transaction.customer?.balance ?? 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-800">
            लेन-देन की पुष्टि करें
          </h3>
          <button
            onClick={handleCancel}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="flex items-center mb-3">
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                transaction.type === 'credit' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
              }`}>
                {transaction.type === 'credit' ? 'उधार' : 'देय'}
              </span>
            </div>

            <div className="space-y-2">
              <div>
                <p className="text-xs text-gray-500">ग्राहक</p>
                <p className="text-sm font-medium text-gray-800">{transaction.customerName}</p>
              </div>

              <div>
                <p className="text-xs text-gray-500">राशि</p>
                <p className="text-sm font-medium text-gray-800">₹ {transaction.amount.toLocaleString('en-IN')}</p>
              </div>

              <div>
                <p className="text-xs text-gray-500">विवरण</p>
                <p className="text-sm text-gray-700">{transaction.description}</p>
              </div>
            </div>
          </div>

          {transaction.type === 'payment' && ((transaction.customer && balance > 0) || (!transaction.customer && transaction.customerId)) && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
              <div className="flex">
                <AlertCircle className="h-5 w-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <div className="ml-3">
                  <p className="text-sm text-yellow-800">
                    <span className="font-medium">याद रखें:</span>
                    {balance > 0
                      ? ` ${balance.toLocaleString('en-IN')} रुपये का बाकी है।`
                      : ' स्वाभाविक रूप से समायोजित होगा।'
                    }
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end space-x-3 px-6 py-4 border-t border-gray-200">
          <button
            onClick={handleCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
          >
            रद्द करें
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-500 hover:bg-primary-600 rounded-md flex items-center"
          >
            <Check className="h-4 w-4 mr-1" />
            पुष्टि करें
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransactionModal;