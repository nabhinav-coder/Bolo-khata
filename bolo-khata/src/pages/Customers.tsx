import React, { useState } from 'react';
import { useCustomers } from '../hooks/useCustomers';
import { Plus, Edit, Trash2, User, Phone, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../contexts/TranslationContext';

const Customers: React.FC = () => {
  const { t } = useTranslation();
  const { customers, loading, error, addCustomer, deleteCustomer, searchCustomers } = useCustomers();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');

  const filteredCustomers = searchCustomers(searchTerm);

  const handleAddCustomer = async () => {
    if (!newCustomerName.trim()) return;

    const { error } = await addCustomer(newCustomerName, newCustomerPhone);

    if (!error) {
      setShowAddForm(false);
      setNewCustomerName('');
      setNewCustomerPhone('');
    }
  };

  const handleDeleteCustomer = async (customer: { id: string; name: string }) => {
    if (window.confirm(`Are you sure you want to delete ${customer.name}?`)) {
      await deleteCustomer(customer.id);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
        <p className="mt-4 text-gray-600">{t('customers_page')} loading...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('customers_page')}</h1>
          <p className="text-sm text-gray-600">Total {customers.length} customers</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center px-4 py-2 text-sm font-medium text-white bg-primary-500 hover:bg-primary-600 rounded-md"
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Customer
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Search */}
      <div>
        <input
          type="text"
          placeholder="Search customers..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
        />
      </div>

      {/* Add Customer Form */}
      {showAddForm && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Customer</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('customer_name')} *</label>
              <input
                type="text"
                value={newCustomerName}
                onChange={(e) => setNewCustomerName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                placeholder={t('customer_name')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('phone')} (Optional)</label>
              <input
                type="tel"
                value={newCustomerPhone}
                onChange={(e) => setNewCustomerPhone(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                placeholder={t('phone')}
              />
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={handleAddCustomer}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-500 hover:bg-primary-600 rounded-md"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customers List */}
      {filteredCustomers.length > 0 ? (
        <div className="grid gap-4">
          {filteredCustomers.map((customer) => (
            <div key={customer.id} className="bg-white rounded-lg shadow-sm p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                    <User className="h-5 w-5 text-primary-600" />
                  </div>
                  <div>
                    <Link to={`/customer/${customer.id}`} className="font-medium text-gray-900 hover:text-primary-600">
                      {customer.name}
                    </Link>
                    {customer.phone && (
                      <div className="text-sm text-gray-500 flex items-center">
                        <Phone className="h-3 w-3 mr-1" />
                        {customer.phone}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Link
                    to={`/customer/${customer.id}`}
                    className="p-2 text-gray-400 hover:text-primary-600"
                    title="View Ledger"
                  >
                    <TrendingUp className="h-4 w-4" />
                  </Link>

                  <Link
                    to={`/customer/${customer.id}?edit=1`}
                    className="p-2 text-gray-400 hover:text-blue-600"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </Link>

                  <button
                    onClick={() => handleDeleteCustomer(customer)}
                    className="p-2 text-gray-400 hover:text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-lg">
          <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <User className="h-6 w-6 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No customers found</h3>
          <p className="text-gray-600 mb-4">Add your first customer</p>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-500 hover:bg-primary-600 rounded-md"
          >
            <Plus className="h-4 w-4 mr-1 inline" />
            Add Customer
          </button>
        </div>
      )}
    </div>
  );
};

export default Customers;