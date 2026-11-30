import { useState, useEffect, useCallback } from 'react';
import type { Customer, Transaction } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabase';

export const useCustomers = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setCustomers([]);
      setLoading(false);
      return;
    }

    fetchCustomers();
  }, [user]);

  const fetchCustomers = async () => {
    if (!user) return;

    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    const customersWithBalances = await Promise.all(
      (data || []).map(async (customer) => {
        const balance = await calculateCustomerBalance(customer.id);
        return { ...customer, balance };
      })
    );

    setCustomers(customersWithBalances);
    setLoading(false);
  };

  const calculateCustomerBalance = async (customerId: string): Promise<number> => {
    const { data, error } = await supabase
      .from('transactions')
      .select('amount, transaction_type')
      .eq('customer_id', customerId)
      .is('correction_of', null);

    if (error) return 0;

    return (data || []).reduce((total, t) => {
      return t.transaction_type === 'credit' ? total + t.amount : total - t.amount;
    }, 0);
  };

  const searchCustomers = useCallback((query: string) => {
    if (!query) {
      return customers;
    }
    const lowerQuery = query.toLowerCase();
    return customers.filter(c =>
      c.name.toLowerCase().includes(lowerQuery) ||
      (c.phone && c.phone.includes(query))
    );
  }, [customers]);

  const getCustomerById = useCallback((id: string) => {
    return customers.find(c => c.id === id);
  }, [customers]);

  const addCustomer = useCallback(async (name: string, phone?: string, address?: string, notes?: string) => {
    if (!user) return { error: new Error('User not authenticated') };

    const { data, error } = await supabase
      .from('customers')
      .insert({
        user_id: user.id,
        name,
        phone: phone || null,
        address: address || null,
        notes: notes || null,
      })
      .select()
      .single();

    if (error) return { error };

    setCustomers(prev => [data as Customer, ...prev]);
    return { error: null, customer: data as Customer };
  }, [user]);

  const updateCustomer = useCallback(async (id: string, updates: Partial<Customer>) => {
    const { error } = await supabase
      .from('customers')
      .update(updates)
      .eq('id', id);

    if (error) return { error };

    setCustomers(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
    return { error: null };
  }, []);

  const deleteCustomer = useCallback(async (id: string) => {
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id);

    if (error) return { error };

    setCustomers(prev => prev.filter(c => c.id !== id));
    return { error: null };
  }, []);

  const getTransactionsForCustomer = useCallback(async (customerId: string): Promise<Transaction[]> => {
    if (!user) return [];

    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('customer_id', customerId)
      .is('correction_of', null)
      .order('created_at', { ascending: false });

    if (error) return [];
    return (data as Transaction[]) || [];
  }, [user]);

  return {
    customers,
    loading,
    error,
    searchCustomers,
    getCustomerById,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    getTransactionsForCustomer,
    refresh: fetchCustomers,
  };
};