import { create } from 'zustand';
import { INITIAL_CUSTOMERS } from '@/data/customers.mock';
import { INITIAL_WAREHOUSES } from '@/data/warehouses.mock';
import type { Customer, Warehouse } from '@/types/customer.types';
import type { CustomerFormValues, WarehouseFormValues } from '@/schemas/shipment.schema';

function cloneCustomers(): Customer[] {
  return INITIAL_CUSTOMERS.map((c) => ({
    ...c,
    notificationPreferences: [...c.notificationPreferences],
  }));
}

function cloneWarehouses(): Warehouse[] {
  return INITIAL_WAREHOUSES.map((w) => ({ ...w }));
}

export interface CustomersStoreState {
  customers: Customer[];
  warehouses: Warehouse[];

  addCustomer: (workspaceId: string, values: CustomerFormValues) => Customer;
  updateCustomer: (customerId: string, values: CustomerFormValues) => void;
  archiveCustomer: (customerId: string) => void;

  addWarehouse: (workspaceId: string, values: WarehouseFormValues) => Warehouse;
  updateWarehouse: (warehouseId: string, values: WarehouseFormValues) => void;
  resetCustomersStore: () => void;
}

export const useCustomersStore = create<CustomersStoreState>((set) => ({
  customers: cloneCustomers(),
  warehouses: cloneWarehouses(),

  addCustomer: (workspaceId, values) => {
    const newCust: Customer = {
      id: `CUST-${Math.floor(400 + Math.random() * 590)}`,
      workspaceId,
      companyName: values.companyName.trim(),
      contactPerson: values.contactPerson.trim(),
      demoContactDetails: values.demoContactDetails.trim(),
      category: values.category,
      billingAddressPlaceholder: values.billingAddressPlaceholder.trim(),
      preferredLanguage: values.preferredLanguage,
      notificationPreferences: ['Simulated ETA updates'],
      status: 'Active',
      region: values.region,
    };
    set((state) => ({ customers: [newCust, ...state.customers] }));
    return newCust;
  },

  updateCustomer: (customerId, values) => {
    set((state) => ({
      customers: state.customers.map((c) =>
        c.id === customerId
          ? {
              ...c,
              companyName: values.companyName.trim(),
              contactPerson: values.contactPerson.trim(),
              demoContactDetails: values.demoContactDetails.trim(),
              category: values.category,
              billingAddressPlaceholder: values.billingAddressPlaceholder.trim(),
              preferredLanguage: values.preferredLanguage,
              region: values.region,
            }
          : c,
      ),
    }));
  },

  archiveCustomer: (customerId) => {
    set((state) => ({
      customers: state.customers.map((c) =>
        c.id === customerId ? { ...c, status: 'Archived' } : c,
      ),
    }));
  },

  addWarehouse: (workspaceId, values) => {
    const newWh: Warehouse = {
      id: `WH-${Math.floor(400 + Math.random() * 590)}`,
      workspaceId,
      name: values.name.trim(),
      locationType: values.locationType,
      demoAddress: values.demoAddress.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      region: values.region,
      operatingHours: values.operatingHours.trim(),
      demoContactDetails: values.demoContactDetails.trim(),
      loadingInstructions: values.loadingInstructions.trim(),
      status: 'Operational',
    };
    set((state) => ({ warehouses: [newWh, ...state.warehouses] }));
    return newWh;
  },

  updateWarehouse: (warehouseId, values) => {
    set((state) => ({
      warehouses: state.warehouses.map((w) =>
        w.id === warehouseId
          ? {
              ...w,
              name: values.name.trim(),
              locationType: values.locationType,
              demoAddress: values.demoAddress.trim(),
              city: values.city.trim(),
              state: values.state.trim(),
              region: values.region,
              operatingHours: values.operatingHours.trim(),
              demoContactDetails: values.demoContactDetails.trim(),
              loadingInstructions: values.loadingInstructions.trim(),
            }
          : w,
      ),
    }));
  },

  resetCustomersStore: () => set({ customers: cloneCustomers(), warehouses: cloneWarehouses() }),
}));
