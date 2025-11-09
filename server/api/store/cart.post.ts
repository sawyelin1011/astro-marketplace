import { createDatabase } from '../../lib/auth/jwt'
import { requireAuth } from '../../lib/auth/jwt'
import type { ApiResponse } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  
  try {
    const body = await readBody(event)
    const { productId, quantity = 1 } = body

    if (!productId || !Number.isInteger(productId) || productId <= 0) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Valid product ID is required'
      })
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Valid quantity is required'
      })
    }

    const db = createDatabase()

    // Get product
    const product = await db
      .prepare(`
        SELECT * FROM products 
        WHERE id = ? AND allow_direct_purchase = 1 AND stock > 0
      `)
      .bind(productId)
      .first()

    if (!product) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Product not available for purchase'
      })
    }

    // Check store access (if user belongs to a store)
    if (user.storeId && product.store_id && user.storeId !== product.store_id) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Cannot purchase products from other stores'
      })
    }

    // Get or create cart from storage
    const cartStorage = useStorage('sessions')
    const cartKey = `cart:${user.id}`
    let cart = await cartStorage.getItem(cartKey) || []

    // Check if product already in cart
    const existingItemIndex = cart.findIndex((item: any) => item.productId === productId)
    
    if (existingItemIndex >= 0) {
      // Update quantity
      const newQuantity = cart[existingItemIndex].quantity + quantity
      
      if (newQuantity > product.stock) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Insufficient stock'
        })
      }
      
      cart[existingItemIndex].quantity = newQuantity
    } else {
      // Add new item
      if (quantity > product.stock) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Insufficient stock'
        })
      }
      
      cart.push({
        productId,
        quantity,
        addedAt: Date.now()
      })
    }

    // Save cart
    await cartStorage.setItem(cartKey, cart)

    // Calculate cart totals
    let totalItems = 0
    let totalCents = 0
    
    for (const item of cart) {
      const itemProduct = await db
        .prepare('SELECT price_cents FROM products WHERE id = ?')
        .bind(item.productId)
        .first()
      
      if (itemProduct) {
        totalItems += item.quantity
        totalCents += itemProduct.price_cents * item.quantity
      }
    }

    const response: ApiResponse = {
      success: true,
      message: 'Item added to cart',
      data: {
        items: cart.length,
        totalItems,
        totalCents
      }
    }

    return response
  } catch (error) {
    console.error('[store/cart] POST error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to add item to cart'
    })
  }
})