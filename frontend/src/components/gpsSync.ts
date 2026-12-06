
export type GPSUpdate = {
  longitude: number
  latitude: number
  index: number
  progress: number
}

type GPSListener = (position: GPSUpdate) => void

const listeners = new Set<GPSListener>()

export function publishGPSUpdate(position: GPSUpdate) {
  listeners.forEach((listener) => listener(position))
}

export function subscribeGPSUpdate(listener: GPSListener) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}
