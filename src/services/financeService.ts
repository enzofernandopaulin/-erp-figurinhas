"use client";

import { supabase } from './supabaseClient';

export interface FinancialTransaction {
  id: string;
  room_id: string;
  movement_id?: string;
  type: 'receita' | 'despesa';
  amount: number; // in BRL
  description: string;
  category: string;
  status: 'concluido' | 'pendente';
  created_at: string;
  user_id: string;
}

export interface FinancialSummary {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  pendingReceivables: number;
  inventoryValue: number;
  avgTransactionAmount: number;
}

export const financeService = {
  // Get financial transactions for a room
  async getTransactionsByRoom(roomId: string): Promise<FinancialTransaction[]> {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as FinancialTransaction[];
  },

  // Create a financial transaction
  async createTransaction(data: Omit<FinancialTransaction, 'id' | 'created_at'>): Promise<FinancialTransaction> {
    const { data: transaction, error } = await supabase
      .from('transactions')
      .insert([data])
      .select()
      .single();

    if (error) throw error;

    // Update movement status if applicable
    if (data.movement_id) {
      await supabase
        .from('movements')
        .update({ status: 'concluido' })
        .eq('id', data.movement_id);
    }

    return transaction as FinancialTransaction;
  },

  // Get financial summary for a room
  async getFinancialSummary(roomId: string): Promise<FinancialSummary> {
    const { data: transactions, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('room_id', roomId);

    if (error) throw error;

    const revenue = transactions.filter(t => t.type === 'receita').map(t => t.amount);
    const expenses = transactions.filter(t => t.type === 'despesa').map(t => t.amount);

    const totalRevenue = revenue.reduce((sum, amt) => sum + amt, 0);
    const totalExpenses = expenses.reduce((sum, amt) => sum + amt, 0);

    // Get inventory value from stock
    const { data: stock } = await supabase
      .from('room_stock')
      .select('quantity, unit_cost')
      .eq('room_id', roomId);

    const inventoryValue = (stock ?? []).reduce((sum, item) => sum + item.quantity * item.unit_cost, 0);

    // Calculate pending receivables (transactions with 'pendente' status)
    const pendingReceivables = transactions
      .filter(t => t.type === 'receita' && t.status === 'pendente')
      .reduce((sum, t) => sum + t.amount, 0);

    // Calculate average transaction amount
    const allTransactions = [...revenue, ...expenses];
    const avgTransactionAmount = allTransactions.length > 0
      ? allTransactions.reduce((sum, amt) => sum + amt, 0) / allTransactions.length
      : 0;

    return {
      totalRevenue,
      totalExpenses,
      netProfit: totalRevenue - totalExpenses,
      pendingReceivables,
      inventoryValue,
      avgTransactionAmount
    };
  },

  // Calculate weighted average cost for inventory
  calculateWeightedAverageCost(
    transactions: { quantity: number; unit_cost: number }[]
  ): number {
    if (transactions.length === 0) return 0;

    const totalCost = transactions.reduce((sum, t) => sum + t.quantity * t.unit_cost, 0);
    const totalQuantity = transactions.reduce((sum, t) => sum + t.quantity, 0);

    return totalCost / totalQuantity;
  }
};