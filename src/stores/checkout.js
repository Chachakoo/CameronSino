import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  checkoutDemoItems,
  savedAddresses,
  savedPaymentMethods,
  shippingMethods,
} from '../data/checkout.js'

export const useCheckoutStore = defineStore('checkout', () => {
  const emailOptIn = ref(false)
  const contactEmail = ref('')
  const addressForm = ref({
    company: '',
    address: '',
    apartment: '',
    state: '',
    city: '',
    zip: '',
    country: 'USA',
  })
  const selectedAddressId = ref(savedAddresses[0].id)
  const selectedShippingId = ref('ups')
  const selectedPaymentId = ref(savedPaymentMethods[0].id)
  const remark = ref('')
  const hasSavedAddress = ref(false)

  const selectedAddress = computed(() =>
    savedAddresses.find((a) => a.id === selectedAddressId.value)
  )
  const selectedShipping = computed(() =>
    shippingMethods.find((s) => s.id === selectedShippingId.value)
  )

  const subtotal = computed(() =>
    checkoutDemoItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  )
  const itemCount = computed(() =>
    checkoutDemoItems.reduce((sum, item) => sum + item.quantity, 0)
  )
  const shippingCost = computed(() => selectedShipping.value?.price ?? 0)
  const tax = computed(() => (hasSavedAddress.value ? 50.0 : 0))
  const total = computed(() => subtotal.value + shippingCost.value + tax.value)

  function saveAddressFromForm() {
    hasSavedAddress.value = true
  }

  return {
    emailOptIn,
    contactEmail,
    addressForm,
    selectedAddressId,
    selectedShippingId,
    selectedPaymentId,
    remark,
    hasSavedAddress,
    checkoutDemoItems,
    savedAddresses,
    savedPaymentMethods,
    shippingMethods,
    selectedAddress,
    selectedShipping,
    subtotal,
    itemCount,
    shippingCost,
    tax,
    total,
    saveAddressFromForm,
  }
})
