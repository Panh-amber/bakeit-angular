import { EntityConfig } from './entity-page';
import { CUSTOMER_TABS, PRODUCT_TABS } from './ui';

export const BATCHES: EntityConfig = {
  dataset: 'ProductBatch',
  singular: 'Product Batch',
  heading: 'Product Management',
  crumb: 'Product Batch',
  searchHint: 'Search batch...',
  startId: 6000,
  groupField: 'ProductID',
  statusField: 'BatchStatus',
  tabs: PRODUCT_TABS,
  icons: ['fa-solid fa-boxes-stacked', 'fa-solid fa-cube', 'fa-solid fa-circle-check', 'fa-solid fa-calendar-xmark'],
  notes: ['Batch records', 'Distinct products', 'Available batches', 'Expired or hold'],
  fields: [
    { name: 'BatchID', label: 'Batch ID', type: 'number', readonly: true },
    { name: 'ProductID', label: 'Product ID', type: 'number' },
    { name: 'BatchCode', label: 'Batch Code' },
    { name: 'Quantity', label: 'Quantity', type: 'number' },
    { name: 'Manufacturer', label: 'Manufacturer' },
    { name: 'ExpiryDate', label: 'Expiry Date', type: 'date' },
    { name: 'ReceivedDate', label: 'Received Date', type: 'date' },
    { name: 'BatchStatus', label: 'Status', select: ['Available', 'Expired', 'Hold'] },
  ],
  columns: ['BatchID', 'ProductID', 'BatchCode', 'Quantity', 'Manufacturer', 'BatchStatus'],
};

export const CARTS: EntityConfig = {
  dataset: 'Cart',
  singular: 'Cart',
  heading: 'Customer Management',
  crumb: 'Cart Management',
  searchHint: 'Search cart...',
  startId: 3000,
  groupField: 'CustomerID',
  tabs: CUSTOMER_TABS,
  icons: ['fa-solid fa-cart-shopping', 'fa-solid fa-users', 'fa-solid fa-circle-check', 'fa-solid fa-circle-exclamation'],
  notes: ['Cart records', 'Distinct customers', 'Not status-based', 'Not status-based'],
  fields: [
    { name: 'CartID', label: 'Cart ID', type: 'number', readonly: true },
    { name: 'CustomerID', label: 'Customer ID', type: 'number' },
    { name: 'CreatedAt', label: 'Created At', type: 'datetime' },
    { name: 'UpdatedAt', label: 'Updated At', type: 'datetime' },
  ],
  columns: ['CartID', 'CustomerID', 'CreatedAt', 'UpdatedAt'],
};

export const CART_ITEMS: EntityConfig = {
  dataset: 'CartItems',
  singular: 'Cart Item',
  heading: 'Customer Management',
  crumb: 'Cart Item Management',
  searchHint: 'Search cart item...',
  startId: 40000,
  groupField: 'CartID',
  tabs: CUSTOMER_TABS,
  icons: ['fa-solid fa-basket-shopping', 'fa-solid fa-cart-shopping', 'fa-solid fa-circle-check', 'fa-solid fa-circle-exclamation'],
  notes: ['Cart item records', 'Distinct carts', 'Not status-based', 'Not status-based'],
  fields: [
    { name: 'CartItemID', label: 'Cart Item ID', type: 'number', readonly: true },
    { name: 'CartID', label: 'Cart ID', type: 'number' },
    { name: 'ProductID', label: 'Product ID', type: 'number' },
    { name: 'Quantity', label: 'Quantity', type: 'number' },
  ],
  columns: ['CartItemID', 'CartID', 'ProductID', 'Quantity'],
};

export const ADMINISTRATORS: EntityConfig = {
  dataset: 'Administrator',
  singular: 'Administrator',
  heading: 'Administrator Management',
  crumb: 'Administrator',
  searchHint: 'Search administrator...',
  startId: 5000,
  groupField: 'Role',
  statusField: 'AdminStatus',
  tabs: [{ label: 'Administrator', link: '/admin/administrators' }],
  icons: ['fa-solid fa-users-gear', 'fa-solid fa-id-badge', 'fa-solid fa-circle-check', 'fa-solid fa-circle-exclamation'],
  notes: ['Administrator records', 'Distinct roles', 'Active-like records', 'Inactive-like records'],
  fields: [
    { name: 'AdminID', label: 'Admin ID', type: 'number', readonly: true },
    { name: 'FullName', label: 'Full Name' },
    { name: 'Email', label: 'Email' },
    { name: 'Password', label: 'Password', type: 'password' },
    { name: 'Role', label: 'Role', select: ['Store Manager', 'Product Manager', 'Order Manager', 'Content Manager', 'Support Agent'] },
    { name: 'AdminStatus', label: 'Status', select: ['Active', 'Inactive', 'Suspended'] },
  ],
  columns: ['AdminID', 'FullName', 'Email', 'Role', 'AdminStatus'],
};
