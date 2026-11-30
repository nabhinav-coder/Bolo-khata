import { useState, useEffect, useCallback } from 'react';
import type { Transaction, Customer, DashboardData } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabase';

export const useDashboard = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setData(null);
      setLoading(false);
      return;
    }

    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const today = new Date();
      const startOfDay = new Date(today.setHours(0, 0, 0, 0));
      const endOfDay = new Date(today.setHours(23, 59, 59, 999));

      const { data: transactions, error: transError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .is('correction_of', null)
        .order('created_at', { ascending: false });

      if (transError) {
        setError(transError.message);
        setLoading(false);
        return;
      }

      const typedTransactions = (transactions as Transaction[]) || [];

      const totalOutstanding = typedTransactions.reduce((total, t) => {
        return t.transaction_type === 'credit' ? total + t.amount : total - t.amount;
      }, 0);

      const todayTransactions = typedTransactions.filter(t => {
        const tDate = new Date(t.created_at);
        return tDate >= startOfDay && tDate <= endOfDay;
      });

      const todayPayments = todayTransactions
        .filter(t => t.transaction_type === 'payment')
        .reduce((sum, t) => sum + t.amount, 0);

      const todayCredits = todayTransactions
        .filter(t => t.transaction_type === 'credit')
        .reduce((sum, t) => sum + t.amount, 0);

      const { count: customerCount, error: countError } = await supabase
        .from('customers')
        .select('id', { count: 'exact' })
        .eq('user_id', user.id);

      if (countError) {
        setError(countError.message);
        setLoading(false);
        return;
      }

      const customerBalances = await calculateCustomerBalances();

      const customersWithDues = customerBalances
        .filter(cb => cb.balance > 0)
        .sort((a, b) => b.balance - a.balance)
        .slice(0, 5);

      const recentTransactions = typedTransactions.slice(0, 10);

      setData({
        totalOutstanding,
        todayPayments,
        todayCredits,
        customerCount: customerCount || 0,
        recentTransactions,
        customersWithDues: customersWithDues.map(c => c.customer),
      });
    } catch (e) {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const calculateCustomerBalances = useCallback(async () => {
    if (!user) return [];

    const { data: customers, error } = await supabase
      .from('customers')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) return [];

    const typedCustomers = (customers as Customer[]) || [];

    const balances = await Promise.all(
      typedCustomers.map(async (customer) => {
        const { data: trans } = await supabase
          .from('transactions')
          .select('amount, transaction_type')
          .eq('customer_id', customer.id)
          .is('correction_of', null);

        const typedTrans = (trans as Transaction[]) || [];
        const balance = typedTrans.reduce((total, t) => {
          return t.transaction_type === 'credit' ? total + t.amount : total - t.amount;
        }, 0);

        return {
          customer: customer,
          balance,
        };
      })
    );

    return balances;
  }, [user]);

  const refresh = useCallback(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return {
    data,
    loading,
    error,
    refresh,
  };
};