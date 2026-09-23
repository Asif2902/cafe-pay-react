import {
  CONTRACT_ADDRESS,
  USDC_ADDRESS,
  ABI_CAFEPAY,
  ABI_ERC20,
  arcMainnet,
} from '../config/wagmi'
import { getUsdcContract } from './rpc'

/** Matches CafePay.MONTHLY_FEE on Arc Mainnet (free renew). */
export const MONTHLY_FEE_UNITS = 0n

export function subscriptionBusyLabel(busyAction) {
  if (busyAction === 'switch') return 'Switching to Arc…'
  if (busyAction === 'approve') return 'Approve USDC…'
  if (busyAction === 'allowance' || busyAction === 'subscription' || busyAction === 'pay') {
    return 'Renewing…'
  }
  return null
}

/**
 * Renew shop subscription on Arc Mainnet.
 * MONTHLY_FEE is 0 — skip USDC approve and only send payMonthlyFee.
 */
export async function payShopSubscription({
  ownerAddress,
  chainId,
  writeContractAsync,
  switchChainAsync,
  onStatus,
}) {
  if (!ownerAddress) {
    throw new Error('Connect your wallet first.')
  }

  if (chainId !== arcMainnet.id) {
    onStatus?.('switch')
    try {
      await switchChainAsync({ chainId: arcMainnet.id })
    } catch (err) {
      const rejected = err?.code === 4001 || String(err?.message || '').includes('User rejected')
      throw new Error(
        rejected
          ? 'Switch to Arc Mainnet in your wallet to renew.'
          : 'Please switch your wallet to Arc Mainnet.',
      )
    }
  }

  if (MONTHLY_FEE_UNITS > 0n) {
    onStatus?.('allowance')
    const usdc = getUsdcContract()
    const allowance = await usdc.allowance(ownerAddress, CONTRACT_ADDRESS)
    if (allowance < MONTHLY_FEE_UNITS) {
      onStatus?.('approve')
      await writeContractAsync({
        address: USDC_ADDRESS,
        abi: ABI_ERC20,
        functionName: 'approve',
        args: [CONTRACT_ADDRESS, MONTHLY_FEE_UNITS],
        chainId: arcMainnet.id,
      })
      await new Promise((resolve) => setTimeout(resolve, 2500))
    }
  }

  onStatus?.('pay')
  return writeContractAsync({
    address: CONTRACT_ADDRESS,
    abi: ABI_CAFEPAY,
    functionName: 'payMonthlyFee',
    args: [],
    chainId: arcMainnet.id,
  })
}
