import React from 'react';
import type { Customer } from '../types';

interface CustomerSelectorProps {
  customers: Customer[];
  selectedCustomer: Customer | null;
  onSelect: (customer: Customer) => void;
}

const CustomerSelector: React.FC<CustomerSelectorProps> = ({
  customers,
  selectedCustomer,
  onSelect,
}) => {
  return (
    <div className="relative">
      <select
        value={selectedCustomer?.id || ''}
        onChange={(e) => {
          const customer = customers.find(c => c.id === e.target.value);
          if (customer) {
            onSelect(customer);
          }
        }}
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
      >
        <option value="">ग्राहक चुनें...</option>
        {customers.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.name}{customer.phone ? ` (${customer.phone})` : ''}
          </option>
        ))}
      </select>
    </div>
  );
};

export default CustomerSelector;