"use client";
import React, { useState, useEffect } from "react";
import { Car } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// -------------------- DATA STRUCTURES --------------------

// Queue
class Queue<T> {
  private items: T[] = [];
  enqueue(item: T) { this.items.push(item); }
  dequeue(): T | undefined { return this.items.shift(); }
  isEmpty() { return this.items.length === 0; }
}

// Linked List
class Node<T> {
  constructor(public data: T, public next: Node<T> | null = null) {}
}
class LinkedList<T> {
  head: Node<T> | null = null;
  append(data: T) {
    const newNode = new Node(data);
    if (!this.head) this.head = newNode;
    else {
      let current = this.head;
      while (current.next) current = current.next;
      current.next = newNode;
    }
  }
  find(predicate: (data: T) => boolean): T | null {
    let current = this.head;
    while (current) {
      if (predicate(current.data)) return current.data;
      current = current.next;
    }
    return null;
  }
  update(predicate: (data: T) => boolean, updater: (data: T) => void) {
    let current = this.head;
    while (current) {
      if (predicate(current.data)) updater(current.data);
      current = current.next;
    }
  }
  toArray(): T[] {
    const arr: T[] = [];
    let current = this.head;
    while (current) { arr.push(current.data); current = current.next; }
    return arr;
  }
}

// Min Heap (for nearest slot allocation)
class MinHeap {
  private heap: number[] = [];
  constructor(init?: number[]) {
    if (init) { this.heap = [...init]; this.heap.sort((a, b) => a - b); }
  }
  insert(val: number) {
    this.heap.push(val);
    this.heap.sort((a, b) => a - b);
  }
  extractMin(): number | null {
    return this.heap.length ? this.heap.shift()! : null;
  }
  getAll() { return this.heap; }
}

// -------------------- PARKING MANAGER --------------------

interface Slot {
  id: number;
  name: string;
  occupied: boolean;
  plate?: string;
}

class ParkingManager {
  private slots = new LinkedList<Slot>();
  private available = new MinHeap();
  private waiting = new Queue<string>();

  constructor(total: number) {
    for (let i = 1; i <= total; i++) {
      const slot = { id: i, name: `S${i}`, occupied: false };
      this.slots.append(slot);
      this.available.insert(i);
    }
  }

  getAllSlots() {
    return this.slots.toArray();
  }

  toggleSlot(id: number) {
    const slot = this.slots.find((s) => s.id === id);
    if (!slot) return;

    if (slot.occupied) {
      // Free slot
      slot.occupied = false;
      slot.plate = undefined;
      this.available.insert(id);

      // Assign to waiting car if exists
      if (!this.waiting.isEmpty()) {
        const nextCar = this.waiting.dequeue()!;
        const freeSlot = this.available.extractMin();
        if (freeSlot !== null) {
          this.slots.update(
            (s) => s.id === freeSlot,
            (s) => {
              s.occupied = true;
              s.plate = nextCar;
            }
          );
        }
      }
    } else {
      // Occupy slot
      slot.occupied = true;
      slot.plate = `CAR${Math.floor(Math.random() * 900) + 100}`;
      const idx = this.available.getAll().indexOf(id);
      if (idx !== -1) this.available.getAll().splice(idx, 1);
    }
  }

  allocateNewCar(plate: string) {
    const freeSlot = this.available.extractMin();
    if (freeSlot === null) {
      this.waiting.enqueue(plate);
      return null;
    }
    this.slots.update(
      (s) => s.id === freeSlot,
      (s) => {
        s.occupied = true;
        s.plate = plate;
      }
    );
    return freeSlot;
  }
}

// -------------------- REACT COMPONENT --------------------

const ParkFlow: React.FC = () => {
  const [manager, setManager] = useState<ParkingManager | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [plate, setPlate] = useState("");

  useEffect(() => {
    const m = new ParkingManager(16);
    setManager(m);
    setSlots(m.getAllSlots());
  }, []);

  const handleSlotClick = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!manager) return;
    manager.toggleSlot(id);
    setSlots([...manager.getAllSlots()]);
  };

  const handleAddCar = () => {
    if (!manager || !plate) return;
    manager.allocateNewCar(plate);
    setSlots([...manager.getAllSlots()]);
    setPlate("");
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-blue-700">🚗 ParkFlow</h1>
        <div className="flex gap-3">
          <button
            onClick={() => alert("Dashboard clicked!")}
            className="px-4 py-2 rounded-lg bg-gray-800 text-white hover:bg-gray-700 transition"
          >
            Dashboard
          </button>
          <button
            onClick={() => alert("Settings clicked!")}
            className="px-4 py-2 rounded-lg bg-gray-800 text-white hover:bg-gray-700 transition"
          >
            Settings
          </button>
        </div>
      </header>

      <div className="mb-6 flex gap-3">
        <input
          type="text"
          placeholder="Enter Car Plate..."
          value={plate}
          onChange={(e) => setPlate(e.target.value)}
          className="p-2 border border-gray-400 rounded-lg w-60"
        />
        <button
          onClick={handleAddCar}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition"
        >
          Park Car
        </button>
      </div>

      <div className="grid grid-cols-4 gap-6 max-w-3xl mx-auto">
        {slots.map((slot) => (
          <div
            key={slot.id}
            onClick={(e) => handleSlotClick(slot.id, e)}
            className="relative h-28 border-2 border-gray-400 rounded-xl bg-white shadow-sm flex flex-col justify-center items-center hover:shadow-md transition"
          >
            <AnimatePresence>
              {slot.occupied && (
                <motion.div
                  initial={{ y: -30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 30, opacity: 0 }}
                  transition={{ duration: 0.4 }}
                  className="absolute inset-2 bg-blue-500 rounded-md flex flex-col items-center justify-center text-white"
                >
                  <Car className="w-5 h-5 mb-1" />
                  <span className="text-xs font-semibold">{slot.plate}</span>
                </motion.div>
              )}
            </AnimatePresence>
            {!slot.occupied && (
              <p className="text-gray-500 text-sm">Empty</p>
            )}
            <p className="text-gray-700 text-xs mt-2 font-semibold">
              {slot.name}
            </p>
          </div>
        ))}
      </div>

      <footer className="mt-10 text-center text-gray-500 text-sm">
        © 2025 ParkFlow | DSA-based Parking Allocation Simulation
      </footer>
    </div>
  );
};

export default ParkFlow;
