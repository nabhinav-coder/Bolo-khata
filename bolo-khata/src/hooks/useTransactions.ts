import { useState, useCallback } from 'react';
import type { Transaction } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabase';

export const useTransactions = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const addTransaction = useCallback(async ({
    customer_id,
    transaction_type,
    amount,
    description,
    correction_of = null,
  }: {
    customer_id: string;
    transaction_type: 'credit' | 'payment';
    amount: number;
    description: string;
    correction_of?: string | null;
  }) => {
    if (!user) {
      return { error: new Error('User not authenticated') };
    }

    if (amount <= 0) {
      return { error: new Error('Amount must be greater than zero') };
    }

    setLoading(true);
    setError(null);

    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id')
      .eq('id', customer_id)
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      setLoading(false);
      return { error: new Error('Customer not found') };
    }

    if (transaction_type === 'payment') {
      const { data: transactions } = await supabase
        .from('transactions')
        .select('amount, transaction_type')
        .eq('customer_id', customer_id)
        .is('correction_of', null);

      const typedTransactions = (transactions as Transaction[]) || [];
      const currentBalance = typedTransactions.reduce((total, t) => {
        return t.transaction_type === 'credit' ? total + t.amount : total - t.amount;
      }, 0);

      if (amount > Math.abs(currentBalance) && currentBalance >= 0) {
        setLoading(false);
        return { error: new Error('Payment cannot exceed outstanding balance') };
      }
    }

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        customer_id,
        transaction_type,
        amount,
        description,
        correction_of,
      })
      .select()
      .single();

    setLoading(false);

    if (error) {
      setError(error.message);
      return { error };
    }

    return { error: null, transaction: data };
  }, [user]);

  const getTransactions = useCallback(async (filters?: {
    customer_id?: string;
    transaction_type?: 'credit' | 'payment';
    date_from?: Date;
    date_to?: Date;
    search?: string;
  }) => {
    if (!user) return [];

    let query = supabase
      .from('transactions')
      .select('*, customers(name, phone)')
      .eq('user_id', user.id);

    if (filters?.customer_id) {
      query = query.eq('customer_id', filters.customer_id);
    }

    if (filters?.transaction_type) {
      query = query.eq('transaction_type', filters.transaction_type);
    }

    if (filters?.date_from) {
      query = query.gte('created_at', filters.date_from.toISOString());
    }

    if (filters?.date_to) {
      query = query.lte('created_at', filters.date_to.toISOString());
    }

    if (filters?.search) {
      query = query.or(`description.ilike.%${filters.search}%,customers.name.ilike.%${filters.search}%`);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      setError(error.message);
      return [];
    }

    return (data as Transaction[]) || [];
  }, [user]);

  const getTransactionsByDate = useCallback(async (date: Date) => {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return await getTransactions({
      date_from: startOfDay,
      date_to: endOfDay,
    });
  }, [getTransactions]);

  const deleteTransaction = useCallback(async (id: string) => {
    if (!user) {
      return { error: new Error('User not authenticated') };
    }

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      setError(error.message);
      return { error };
    }

    return { error: null };
  }, [user]);

  return {
    loading,
    error,
    addTransaction,
    getTransactions,
    getTransactionsByDate,
    deleteTransaction,
  };
};