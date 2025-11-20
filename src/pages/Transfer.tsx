"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  User,
  ArrowDownCircle,
  ArrowUpCircle,
  Send,
  Phone,
  Receipt,
  Store,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface Account {
  account_number: string;
  balance: number;
  account_type: string;
}

export default function Transfer() {
  const { toast } = useToast();

  const [fromAccount, setFromAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // Form States
  const [toAccount, setToAccount] = useState("");
  const [amount, setAmount] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [billReference, setBillReference] = useState("");
  const [merchantCode, setMerchantCode] = useState("");

  // Get logged-in customer
  const rawUser = JSON.parse(localStorage.getItem("bankUser") || "{}");
  const customerId = rawUser.customer_id;
  const customerName = `${rawUser.first_name} ${rawUser.last_name}`;

  // Fetch sender's account
  useEffect(() => {
    if (!customerId) {
      toast({
        title: "Access Denied",
        description: "Please log in to perform transactions.",
        variant: "destructive",
      });
      return;
    }

    const fetchAccount = async () => {
      try {
        const res = await fetch(`/api/get_accounts/?customer_id=${customerId}`);
        if (!res.ok) throw new Error("Failed to load account");
        const accounts = await res.json();
        if (!accounts.length) throw new Error("No account found");

        setFromAccount(accounts[0]);
      } catch (err: any) {
        toast({
          title: "Error",
          description: err.message,
          variant: "destructive",
        });
      }
    };

    fetchAccount();
  }, [customerId, toast]);

  // Validate recipient account number
  const validateRecipient = async () => {
    if (!toAccount || toAccount.length !== 11 || !/^\d+$/.test(toAccount)) {
      toast({
        title: "Invalid Account",
        description: "Recipient account must be 11 digits.",
        variant: "destructive",
      });
      return false;
    }

    if (toAccount === fromAccount?.account_number) {
      toast({
        title: "Invalid Transfer",
        description: "You cannot transfer to your own account.",
        variant: "destructive",
      });
      return false;
    }

    setVerifying(true);
    try {
      const res = await fetch(`/api/get_accounts/?account_number=${toAccount}`);
      if (!res.ok) throw new Error("Account not found");
      const accounts = await res.json();
      if (!accounts.length) throw new Error("Recipient account does not exist");
      return true;
    } catch (err: any) {
      toast({
        title: "Recipient Not Found",
        description: err.message,
        variant: "destructive",
      });
      return false;
    } finally {
      setVerifying(false);
    }
  };

  // Generic transaction handler
  const processTransaction = async (type: string, extraData: any = {}) => {
    if (!fromAccount) return;

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount.",
        variant: "destructive",
      });
      return;
    }

    if (
      type === "withdraw" ||
      type === "transfer" ||
      type === "airtime" ||
      type === "bill" ||
      type === "merchant"
    ) {
      if (amountNum > fromAccount.balance) {
        toast({
          title: "Insufficient Balance",
          description: `Available: UGX ${fromAccount.balance.toLocaleString()}`,
          variant: "destructive",
        });
        return;
      }
    }

    if (type === "transfer") {
      const valid = await validateRecipient();
      if (!valid) return;
    }

    setLoading(true);
    try {
      const payload: any = {
        account_number: fromAccount.account_number,
        type,
        amount: amountNum,
        ...extraData,
      };

      const res = await fetch("/api/make_transaction/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Transaction failed");
      }

      const successMessages: Record<string, string> = {
        deposit: `Deposited UGX ${amountNum.toLocaleString()}`,
        withdraw: `Withdrew UGX ${amountNum.toLocaleString()}`,
        transfer: `Sent UGX ${amountNum.toLocaleString()} to ${toAccount}`,
        airtime: `Bought airtime UGX ${amountNum.toLocaleString()} for ${phoneNumber}`,
        bill: `Paid bill UGX ${amountNum.toLocaleString()} (Ref: ${billReference})`,
        merchant: `Paid merchant UGX ${amountNum.toLocaleString()} (Code: ${merchantCode})`,
      };

      toast({
        title: "Success!",
        description: successMessages[type],
        icon: <CheckCircle2 className="h-5 w-5 text-green-600" />,
      });

      // Reset form
      setAmount("");
      setToAccount("");
      setPhoneNumber("");
      setBillReference("");
      setMerchantCode("");

      // Refresh balance
      const updated = await fetch(
        `/api/get_accounts/?customer_id=${customerId}`
      );
      const accs = await updated.json();
      setFromAccount(accs[0]);
    } catch (err: any) {
      toast({
        title: "Transaction Failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!fromAccount) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-gray-600 animate-pulse">
          Loading your account...
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-5xl font-bold bg-gradient-to-r from-yellow-600 via-green-600 to-black bg-clip-text text-transparent">
          Smart Transactions
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Deposit, Withdraw, Transfer, Pay Bills & Buy Airtime — All in one
          place
        </p>
      </motion.div>

      {/* Account Summary */}
      <Card className="bg-gradient-to-r from-black to-yellow-600 text-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <User className="h-6 w-6" />
            {customerName}'s Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between">
            <span>Account Number</span>
            <span className="font-mono text-xl">
              {fromAccount.account_number}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Type</span>
            <span className="capitalize">{fromAccount.account_type}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-lg">Available Balance</span>
            <span className="text-3xl font-bold">
              UGX {fromAccount.balance.toLocaleString()}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Transaction Tabs */}
      <Tabs defaultValue="transfer" className="w-full">
        <TabsList className="grid grid-cols-3 lg:grid-cols-6 w-full h-auto">
          <TabsTrigger value="transfer" className="flex items-center gap-2">
            <Send className="h-4 w-4" /> Transfer
          </TabsTrigger>
          <TabsTrigger value="deposit" className="flex items-center gap-2">
            <ArrowDownCircle className="h-4 w-4" /> Deposit
          </TabsTrigger>
          <TabsTrigger value="withdraw" className="flex items-center gap-2">
            <ArrowUpCircle className="h-4 w-4" /> Withdraw
          </TabsTrigger>
          <TabsTrigger value="airtime" className="flex items-center gap-2">
            <Phone className="h-4 w-4" /> Airtime
          </TabsTrigger>
          <TabsTrigger value="bill" className="flex items-center gap-2">
            <Receipt className="h-4 w-4" /> Pay Bill
          </TabsTrigger>
          <TabsTrigger value="merchant" className="flex items-center gap-2">
            <Store className="h-4 w-4" /> Merchant
          </TabsTrigger>
        </TabsList>

        {/* TRANSFER */}
        <TabsContent value="transfer">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowRight className="h-5 w-5" />
                Send Money
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label>Recipient Account Number</Label>
                <Input
                  placeholder="e.g. 12345678901"
                  value={toAccount}
                  onChange={(e) =>
                    setToAccount(e.target.value.replace(/\D/g, "").slice(0, 11))
                  }
                  maxLength={11}
                  className="font-mono text-lg"
                />
                {toAccount.length > 0 && toAccount.length < 11 && (
                  <p className="text-xs text-orange-600 mt-1">
                    {11 - toAccount.length} digits remaining
                  </p>
                )}
              </div>
              <div>
                <Label>Amount (UGX)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <Input
                    type="number"
                    placeholder="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-10 text-lg"
                    min="1"
                  />
                </div>
              </div>
              <Button
                onClick={() => processTransaction("transfer")}
                disabled={loading || verifying || !toAccount || !amount}
                className="w-full bg-green-600 hover:bg-green-700"
                size="lg"
              >
                {loading || verifying ? "Processing..." : "Send Money"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* DEPOSIT */}
        <TabsContent value="deposit">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-600">
                <ArrowDownCircle className="h-6 w-6" />
                Deposit Funds
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label>Amount to Deposit (UGX)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <Input
                    type="number"
                    placeholder="e.g. 50000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-10 text-lg"
                  />
                </div>
              </div>
              <Button
                onClick={() => processTransaction("deposit")}
                disabled={loading || !amount}
                className="w-full bg-green-600 hover:bg-green-700"
                size="lg"
              >
                Deposit Money
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* WITHDRAW */}
        <TabsContent value="withdraw">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <ArrowUpCircle className="h-6 w-6" />
                Withdraw Cash
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label>Amount to Withdraw (UGX)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <Input
                    type="number"
                    placeholder="e.g. 20000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-10 text-lg"
                  />
                </div>
              </div>
              <Button
                onClick={() => processTransaction("withdraw")}
                disabled={loading || !amount}
                className="w-full bg-red-600 hover:bg-red-700"
                size="lg"
              >
                Withdraw Cash
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* AIRTIME */}
        <TabsContent value="airtime">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-600">
                <Phone className="h-6 w-6" />
                Buy Airtime
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label>Phone Number</Label>
                <Input
                  placeholder="e.g. 0771234567"
                  value={phoneNumber}
                  onChange={(e) =>
                    setPhoneNumber(
                      e.target.value.replace(/\D/g, "").slice(0, 10)
                    )
                  }
                  maxLength={10}
                />
              </div>
              <div>
                <Label>Amount (UGX)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <Input
                    type="number"
                    placeholder="e.g. 5000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Button
                onClick={() =>
                  processTransaction("airtime", { phone_number: phoneNumber })
                }
                disabled={loading || !phoneNumber || !amount}
                className="w-full bg-blue-600 hover:bg-blue-700"
                size="lg"
              >
                Buy Airtime
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PAY BILL */}
        <TabsContent value="bill">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-600">
                <Receipt className="h-6 w-6" />
                Pay Utility Bill
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label>Bill Reference (e.g. UMEME 123456)</Label>
                <Input
                  placeholder="Enter bill reference"
                  value={billReference}
                  onChange={(e) => setBillReference(e.target.value)}
                />
              </div>
              <div>
                <Label>Amount (UGX)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 85000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <Button
                onClick={() =>
                  processTransaction("bill", { bill_reference: billReference })
                }
                disabled={loading || !billReference || !amount}
                className="w-full bg-purple-600 hover:bg-purple-700"
                size="lg"
              >
                Pay Bill
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PAY MERCHANT */}
        <TabsContent value="merchant">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-600">
                <Store className="h-6 w-6" />
                Pay Merchant
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label>Merchant Code</Label>
                <Input
                  placeholder="e.g. SHOP001"
                  value={merchantCode}
                  onChange={(e) =>
                    setMerchantCode(e.target.value.toUpperCase())
                  }
                />
              </div>
              <div>
                <Label>Amount (UGX)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 45000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <Button
                onClick={() =>
                  processTransaction("merchant", {
                    merchant_code: merchantCode,
                  })
                }
                disabled={loading || !merchantCode || !amount}
                className="w-full bg-orange-600 hover:bg-orange-700"
                size="lg"
              >
                Pay Merchant
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Info */}
      <div className="flex items-start gap-2 text-sm text-muted-foreground bg-gray-50 p-4 rounded-lg">
        <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
        <p>
          All transactions are secure and instant. For deposits & withdrawals,
          visit a branch or agent. Transfers, airtime, bills, and merchant
          payments are processed immediately.
        </p>
      </div>
    </div>
  );
}
