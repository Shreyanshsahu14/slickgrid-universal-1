import type {
  BackendService,
  BackendServiceOption,
} from '@slickgrid-universal/common';
import axios from 'axios';

export class CustomBackendService implements BackendService {
  options: BackendServiceOption;

  constructor(options?: Partial<BackendServiceOption>) {
    this.options = options as BackendServiceOption;
  }

  /** Required lifecycle methods */
  init(options?: BackendServiceOption) {
    this.options = { ...this.options, ...options };
  }

  updateOptions(serviceOptions?: Partial<BackendServiceOption>) {
    this.options = { ...this.options, ...serviceOptions };
  }

  resetPaginationOptions() {
    // optional reset logic
  }

  /**
   * Matches interface: accepts optional options,
   * returns a string query (we’ll just return base URL)
   */
  buildQuery(_serviceOptions?: BackendServiceOption): string {
    // We return only the base URL, pagination handled in processQuery()
    return `https://dummyjson.com/products`;
  }

  /**
   * Custom helper for React component to fetch per-page data
   */
  async processQuery(pageNumber: number, pageSize: number) {
    const skip = (pageNumber - 1) * pageSize;
    const url = `https://dummyjson.com/products?limit=${pageSize}&skip=${skip}`;
    const res = await axios.get(url);
    return {
      data: res.data.products,
      totalItems: res.data.total,
    };
  }

  /**
   * Required interface method
   * (used when SlickGrid calls `backendService.process(...)`)
   */
  async process(query: string) {
    const res = await axios.get(query);
    return {
      data: res.data.products,
      totalItems: res.data.total,
    };
  }

  // These must return strings to match the interface
  processOnFilterChanged() {
    return '';
  }
  processOnSortChanged() {
    return '';
  }
  processOnPaginationChanged() {
    return '';
  }
}
