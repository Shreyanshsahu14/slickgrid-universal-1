import React, { useEffect, useRef, useState } from 'react';
import {
  SlickgridReact,
  SlickgridReactInstance,
  Column,
  GridOption,
  Filters,
  Formatters,
  OperatorType,
  GridStateChange,
} from 'slickgrid-react';

const TOTAL_ITEMS = 5000;

/** Simulate backend data */
function generateServerData() {
  const data: any[] = [];
  for (let i = 0; i < TOTAL_ITEMS; i++) {
    const randomPercent = Math.floor(Math.random() * 100);
    data.push({
      id: i,
      title: `Task ${i}`,
      description: i % 5 ? `desc ${i}` : '',
      percentComplete: randomPercent,
      start: new Date(2023, 0, (i % 28) + 1),
      finish: new Date(2023, 0, ((i + 7) % 28) + 1),
      duration: (i % 10) + 1,
      completed: randomPercent > 80,
    });
  }
  return data;
}
const SERVER_DATA = generateServerData();

/** Simulated server call returning 1 page (no filter logic) */
let apiFetchCount = 0;

async function fetchPageFromServer(page: number, size: number) {
  apiFetchCount++;
  const start = (page - 1) * size;
  const end = start + size;

  console.log(`📡 [API CALL #${apiFetchCount}] Fetching page ${page} (${start}-${end})`);

  const pageData = SERVER_DATA.slice(start, end);

  // simulate network latency
  await new Promise((r) => setTimeout(r, 300));

  return { content: pageData, total: SERVER_DATA.length, apiFetchCount };
}

const Example42_PerPageLocalFilter: React.FC = () => {
  const reactGridRef = useRef<SlickgridReactInstance | null>(null);
  const [columns, setColumns] = useState<Column[]>([]);
  const [options, setOptions] = useState<GridOption | undefined>(undefined);
  const [rawPageData, setRawPageData] = useState<any[]>([]);
  const [filteredDataset, setFilteredDataset] = useState<any[]>([]);
  const [pageSize, setPageSize] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [totalRecords, setTotalRecords] = useState(TOTAL_ITEMS);
  const [loading, setLoading] = useState(false);

  /** 1️⃣ Define columns + grid options */
  useEffect(() => {
    const cols: Column[] = [
      {
        id: 'title',
        name: 'Title',
        field: 'id',
        sortable: true,
        filterable: true,
        formatter: (_r, _c, val) => `Task ${val}`,
      },
      { id: 'description', name: 'Description', field: 'description', filterable: true, sortable: true },
      {
        id: 'percentComplete',
        name: '% Complete',
        field: 'percentComplete',
        type: 'number',
        sortable: true,
        filterable: true,
        formatter: Formatters.progressBar,
        filter: { model: Filters.slider, operator: OperatorType.rangeInclusive },
      },
      {
        id: 'completed',
        name: 'Completed',
        field: 'completed',
        formatter: Formatters.checkmarkMaterial,
        exportWithFormatter: true,
        filterable: true,
        sortable: true,
        filter: {
          collection: [
            { value: '', label: '' },
            { value: true, label: 'True' },
            { value: false, label: 'False' },
          ],
          model: Filters.singleSelect,
        },
      },
    ];

    const opts: GridOption = {
      enableFiltering: true,
      enableSorting: true,
      showHeaderRow: true,
      headerRowHeight: 35,
      rowHeight: 40,
      enableAutoResize: true,
      explicitInitialization: true,
      enablePagination: false, // we'll manage pagination manually
    };

    setColumns(cols);
    setOptions(opts);
  }, []);

  /** 2️⃣ Fetch one page from server when page/pageSize changes */
  useEffect(() => {
    async function loadPage() {
      setLoading(true);
      const { content, total } = await fetchPageFromServer(currentPage, pageSize);
      setRawPageData(content);
      setTotalRecords(total);
      setLoading(false);
    }
    loadPage();
  }, [currentPage, pageSize]);

  /** 3️⃣ Apply filters locally (whenever filters or new data changes) */
  useEffect(() => {
    if (!rawPageData.length) return;

    const filtered = rawPageData.filter((item) =>
      Object.entries(filters).every(([key, term]) => {
        if (term === '' || term == null) return true;
        const value = String(item[key] ?? '').toLowerCase();
        return value.includes(String(term).toLowerCase());
      })
    );

    setFilteredDataset(filtered);
  }, [rawPageData, filters]);

  /** 4️⃣ Capture filter changes but don't fetch again */
  function reactGridReady(reactGrid: SlickgridReactInstance) {
    reactGridRef.current = reactGrid;
    const gridStateService = reactGrid.gridStateService as any;

    if (gridStateService?.onGridStateChanged) {
      gridStateService.onGridStateChanged.subscribe((_e: Event, args: GridStateChange) => {
        if (args.change?.type === 'filter') {
          const newFilters: Record<string, any> = {};
          for (const f of args.gridState?.filters || []) {
            newFilters[f.columnId] = f.searchTerms?.[0];
          }
          setFilters(newFilters);
        }
      });
    }
  }

  /** 5️⃣ Pagination controls */
  const totalPages = Math.ceil(totalRecords / pageSize);
  function nextPage() {
    if (currentPage < totalPages) setCurrentPage((p) => p + 1);
  }
  function prevPage() {
    if (currentPage > 1) setCurrentPage((p) => p - 1);
  }
  function pageSizeChanged(newSize: number | string) {
    setPageSize(+newSize);
    setCurrentPage(1);
  }

  /** 6️⃣ Render */
  return !options ? (
    <div>Loading grid...</div>
  ) : (
    <div id="demo-container" style={{ padding: '1rem' }}>
      <h2>Example 42 – Per-Page Fetch with Local Filtering</h2>

      <div style={{ marginBottom: 10 }}>
        <span>
          Page Size:{' '}
          <input
            type="number"
            value={pageSize}
            min={5}
            style={{ width: 60 }}
            onChange={(e) => pageSizeChanged(e.target.value)}
          />
        </span>

        <button style={{ marginLeft: 10 }} onClick={prevPage} disabled={currentPage === 1}>
          Prev
        </button>
        <span style={{ margin: '0 10px' }}>
          Page {currentPage} of {totalPages} ({totalRecords} total)
        </span>
        <button onClick={nextPage} disabled={currentPage === totalPages}>
          Next
        </button>
      </div>

      {loading && <div style={{ marginBottom: 10 }}>🔄 Fetching Page {currentPage}...</div>}

      <SlickgridReact
        gridId="grid42"
        columns={columns}
        options={options}
        dataset={filteredDataset}
        onReactGridCreated={(e) => reactGridReady(e.detail)}
      />
    </div>
  );
};

export default Example42_PerPageLocalFilter;
