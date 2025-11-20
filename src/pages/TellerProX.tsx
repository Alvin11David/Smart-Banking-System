"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useMotionValue, useTransform } from "framer-motion";
import { 
  UserPlus, Wallet, Lock, Unlock, Mic, Sparkles, 
  ArrowDownToLine, ArrowUpFromLine, Users, DollarSign,
  TrendingUp, AlertCircle, Headphones, Globe
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";

export default function TellerProX() {
  const { toast } = useToast();
  const [cashInDrawer, setCashInDrawer] = useState(28475000);
  const [queueCount, setQueueCount] = useState(7);
  const [isListening, setIsListening] = useState(false);
  const [currentCustomer, setCurrentCustomer] = useState({
    name: "Nakato Prossy",
    account: "1002847591",
    balance: 8750000,
    mood: "neutral",
    since: "2 mins ago"
  });

  // Forex mock
  const [rates, setRates] = useState({ USD: 3700, EUR: 4100, KES: 28.5 });

  // 3D Tilt Effect
  const cardRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useTransform(y, [-100, 100], [30, -30]);
  const rotateY = useTransform(x, [-100, 100], [-30, 30]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set(e.clientX - centerX);
    y.set(e.clientY - centerY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  // Simulate queue
  useEffect(() => {
    const interval = setInterval(() => {
      setQueueCount(prev => prev + Math.floor(Math.random() * 3) - 1);
    }, 12000);
    return () => clearInterval(interval);
  }, []);

  // Voice command mock
  const handleVoice = () => {
    setIsListening(true);
    toast({ title: "Listening...", description: "Say 'Deposit 1 million'" });
    setTimeout(() => {
      setIsListening(false);
      toast({ title: "Heard!", description: "Depositing UGX 1,000,000" });
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      {/* Animated Grid Background */}
      <div className="fixed inset-0 bg-gradient-to-br from-purple-900 via-black to-cyan-900 opacity-50" />
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:50px_50px]" />

      {/* Floating Particles */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 bg-cyan-400 rounded-full blur-xl"
          animate={{
            x: [0, 300, -200, 0],
            y: [0, -300, 200, 0],
            opacity: [0, 0.8, 0.3, 0]
          }}
          transition={{
            duration: 20 + i * 5,
            repeat: Infinity,
            ease: "linear"
          }}
          style={{ top: `${20 + i * 15}%`, left: `${10 + i * 15}%` }}
        />
      ))}

      <div className="relative z-10 p-8 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ y: -100 }}
          animate={{ y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-8xl font-black bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent">
            TELLER PRO X
          </h1>
          <p className="text-2xl text-cyan-300 mt-4 font-light tracking-wider">
            Next-Gen Banking Terminal • Station 03
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Left: Customer in Service */}
          <motion.div
            initial={{ opacity: 0, x: -100 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-1"
          >
            <Card className="bg-gradient-to-b from-purple-900/50 to-black/80 backdrop-blur-xl border-cyan-500/50 shadow-2xl shadow-cyan-500/20">
              <div className="p-8">
                <div className="flex items-center justify-between mb-6">
                  <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-400 text-lg px-4">
                    NOW SERVING
                  </Badge>
                  <Sparkles className="w-8 h-8 text-yellow-400 animate-pulse" />
                </div>

                <Avatar className="w-32 h-32 mx-auto border-4 border-cyan-400 shadow-2xl">
                  <AvatarFallback className="text-4xl font-bold bg-gradient-to-br from-purple-600 to-cyan-600">
                    NP
                  </AvatarFallback>
                </Avatar>

                <h3 className="text-3xl font-bold text-center mt-6">{currentCustomer.name}</h3>
                <p className="text-cyan-300 text-center text-lg">{currentCustomer.account}</p>
                <p className="text-4xl font-black text-center mt-4 text-green-400">
                  UGX {currentCustomer.balance.toLocaleString()}
                </p>

                <div className="mt-8 space-y-4">
                  <div className="flex justify-between">
                    <span>Mood</span>
                    <span className="text-yellow-400">Neutral • 68%</span>
                  </div>
                  <Progress value={68} className="h-3 bg-white/10" />
                </div>

                <div className="flex gap-3 mt-8">
                  <Button className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700">
                    <ArrowDownToLine className="mr-2" /> Deposit
                  </Button>
                  <Button className="flex-1 bg-gradient-to-r from-red-500 to-pink-600">
                    <ArrowUpFromLine className="mr-2" /> Withdraw
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Center: Main Terminal */}
          <div className="lg:col-span-2 space-y-8">
            {/* Cash Drawer */}
            <motion.div
              ref={cardRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              style={{ rotateX, rotateY, perspective: 1000 }}
              className="relative"
            >
              <Card className="bg-gradient-to-br from-cyan-900/80 via-purple-900/80 to-pink-900/80 backdrop-blur-2xl border-2 border-cyan-500/50 shadow-2xl shadow-cyan-500/50">
                <div className="p-10">
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="text-4xl font-bold flex items-center gap-4">
                      <Wallet className="w-12 h-12 text-cyan-400" />
                      Cash Drawer
                    </h2>
                    <Badge className="text-2xl px-6 py-2 bg-green-500/20 text-green-300 border-green-400">
                      OPEN
                    </Badge>
                  </div>

                  <p className="text-7xl font-black text-center bg-gradient-to-r from-cyan-400 to-green-400 bg-clip-text text-transparent">
                    UGX {cashInDrawer.toLocaleString()}
                  </p>

                  <div className="grid grid-cols-2 gap-6 mt-10">
                    {[
                      { label: "100,000", count: 45 },
                      { label: "50,000", count: 120 },
                      { label: "20,000", count: 89 },
                      { label: "10,000", count: 200 },
                    ].map((note) => (
                      <div key={note.label} className="bg-white/5 rounded-2xl p-6 text-center border border-white/10">
                        <p className="text-3xl font-bold text-cyan-300">{note.count}x</p>
                        <p className="text-gray-400">UGX {note.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </motion.div>

            {/* Quick Actions */}
            <div className="grid grid-cols-4 gap-6">
              {[
                { icon: UserPlus, label: "New Account", color: "from-blue-500 to-cyan-600" },
                { icon: Lock, label: "Freeze", color: "from-orange-500 to-red-600" },
                { icon: Unlock, label: "Unfreeze", color: "from-green-500 to-emerald-600" },
                { icon: Headphones, label: "Support", color: "from-purple-500 to-pink-600" },
              ].map((action) => (
                <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
                  <Button className={`h-28 w-full bg-gradient-to-br ${action.color} hover:opacity-90 shadow-2xl`}>
                    <div className="flex flex-col items-center gap-3">
                      <action.icon className="w-10 h-10" />
                      <span className="text-sm font-bold">{action.label}</span>
                    </div>
                  </Button>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Right: Live Data */}
          <motion.div
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-8"
          >
            {/* Queue */}
            <Card className="bg-gradient-to-b from-red-900/50 to-black/80 backdrop-blur-xl border-red-500/50">
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-bold flex items-center gap-3">
                    <Users className="w-8 h-8 text-red-400" />
                    Queue
                  </h3>
                  <Badge className="text-3xl bg-red-500/20 text-red-300 border-red-400">
                    {queueCount}
                  </Badge>
                </div>
                <Progress value={(queueCount / 15) * 100} className="mt-4 h-6 bg-white/10" />
                <p className="text-sm text-gray-400 mt-2">Avg wait: 4.2 mins</p>
              </div>
            </Card>

            {/* Forex Rates */}
            <Card className="bg-gradient-to-br from-cyan-900/50 to-purple-900/50 backdrop-blur-xl border-cyan-500/30">
              <div className="p-6">
                <h3 className="text-xl font-bold flex items-center gap-3 mb-6">
                  <Globe className="w-6 h-6 text-cyan-400" />
                  Live Forex
                </h3>
                {Object.entries(rates).map(([curr, rate]) => (
                  <div key={curr} className="flex justify-between items-center py-3 border-b border-white/10 last:border-0">
                    <span className="text-2xl font-bold">{curr}</span>
                    <span className="text-3xl font-black text-cyan-300">
                      {rate.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Voice Command */}
            <motion.div whileHover={{ scale: 1.05 }}>
              <Button
                onClick={handleVoice}
                className="w-full h-32 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 relative overflow-hidden"
              >
                <motion.div
                  animate={{ scale: isListening ? [1, 1.2, 1] : 1 }}
                  transition={{ duration: 0.5, repeat: isListening ? Infinity : 0 }}
                  className="absolute inset-0 bg-white/20 rounded-full"
                  style={{ width: isListening ? "200%" : "0%" }}
                />
                <Mic className="w-16 h-16" />
                <p className="text-xl font-bold mt-4">Voice Command</p>
                {isListening && <p className="text-sm animate-pulse">Listening...</p>}
              </Button>
            </motion.div>
          </motion.div>
        </div>

        {/* Floating Action Orb */}
        <motion.div
          animate={{ y: [0, -20, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
          className="fixed bottom-10 right-10"
        >
          <Button
            size="lg"
            className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 shadow-2xl shadow-cyan-500/50 hover:shadow-cyan-500/80"
          >
            <Sparkles className="w-10 h-10" />
          </Button>
        </motion.div>
      </div>
    </div>
  );
}