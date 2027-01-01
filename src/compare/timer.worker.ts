import { measure } from './compute'
import type { Job } from './study'

self.onmessage = (event: MessageEvent<Job[]>) => {
  const values = event.data.map((job) => measure(job))
  self.postMessage(values)
}
