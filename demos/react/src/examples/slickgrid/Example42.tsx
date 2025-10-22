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

const NB_ITEMS = 5000;

/** Generate Random Data */
function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

function loadData(itemCount: number): any[] {
  const tempDataset: any[] = [];
  for (let i = 0; i < itemCount; i++) {
    const randomDuration = randomBetween(0, 365);
    const randomPercent = randomBetween(0, 100);
    const randomYear = new Date().getFullYear();
    const randomMonth = randomBetween(0, 11);
    const randomDay = randomBetween(1, 28);

    tempDataset.push({
      id: i,
      title: 'Task ' + i,
      description: i % 5 ? 'desc ' + i : '',
      duration: randomDuration,
      percentComplete: randomPercent,
      start: new Date(randomYear, randomMonth, randomDay),
      finish: new Date(randomYear, randomMonth, randomDay + 7),
      completed: randomPercent > 80,
    });
  }
  return tempDataset;
}

const Example42_PerPageFilter: React.FC = () => {
  const reactGridRef = useRef<SlickgridReactInstance | null>(null);
  const [columns, setColumns] = useState<Column[]>([]);
  const [options, setOptions] = useState<GridOption | undefined>(undefined);
  const [dataset] = useState<any[]>(loadData(NB_ITEMS));
  const [filteredDataset, setFilteredDataset] = useState<any[]>([]);
  const [pageSize, setPageSize] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  /** 1️⃣ Define Grid */
  useEffect(() => {
    const cols: Column[] = [
      {
        id: 'title',
        name: 'Title',
        field: 'id',
        minWidth: 100,
        sortable: true,
        filterable: true,
        formatter: (_row, _cell, val) => `Task ${val}`,
      },
      {
        id: 'description',
        name: 'Description',
        field: 'description',
        minWidth: 80,
        sortable: true,
        filterable: true,
      },
      {
        id: 'percentComplete',
        name: '% Complete',
        field: 'percentComplete',
        type: 'number',
        minWidth: 120,
        sortable: true,
        formatter: Formatters.progressBar,
        filterable: true,
        filter: {
          model: Filters.slider,
          operator: OperatorType.rangeInclusive,
        },
      },
      {
        id: 'start',
        name: 'Start',
        field: 'start',
        formatter: Formatters.dateIso,
        sortable: true,
        type: 'date',
        minWidth: 100,
        filterable: true,
        filter: { model: Filters.compoundDate },
      },
      {
        id: 'finish',
        name: 'Finish',
        field: 'finish',
        formatter: Formatters.dateIso,
        sortable: true,
        type: 'date',
        minWidth: 100,
        filterable: true,
        filter: { model: Filters.dateRange },
      },
      {
        id: 'duration',
        name: 'Duration',
        field: 'duration',
        type: 'number',
        sortable: true,
        filterable: true,
        filter: {
          model: Filters.input,
          operator: OperatorType.rangeExclusive,
        },
      },
      {
        id: 'completed',
        name: 'Completed',
        field: 'completed',
        formatter: Formatters.checkmarkMaterial,
        exportWithFormatter: true,
        sortable: true,
        filterable: true,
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
      enablePagination: false, // disable SlickGrid internal pagination
      explicitInitialization: true,
    };

    setColumns(cols);
    setOptions(opts);
  }, []);

  /** 2️⃣ Init first page */
  useEffect(() => {
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    setFilteredDataset(dataset.slice(start, end));
  }, [dataset, currentPage, pageSize]);

  /** 3️⃣ React Grid Ready */
  function reactGridReady(reactGrid: SlickgridReactInstance) {
    reactGridRef.current = reactGrid;
    const gridStateService = reactGrid.gridStateService as any;

    // ✅ Backward-compatible subscription
    if (gridStateService?.eventHandler?.subscribe) {
      gridStateService.eventHandler.subscribe('onFilterChanged', (_e: Event, _args: any) => {
        console.log('Filter changed (legacy API)');
        handleFilterChanged();
      });
    } else if (gridStateService?.onGridStateChanged) {
      // ✅ For newer versions (3.1+)
      gridStateService.onGridStateChanged.subscribe((_e: Event, args: GridStateChange) => {
        if (args.change?.type === 'filter') {
          console.log('Filter changed:', args.gridState?.filters);
          handleFilterChanged();
        }
      });
    } else {
      console.warn('⚠️ Could not attach filter listener — no known API found');
    }
  }

  /** 4️⃣ Apply Filter Per Page */
  function handleFilterChanged() {
    const grid = reactGridRef.current?.slickGrid;
    if (!grid) return;

    const filters = grid
      .getColumns()
      .filter((col) => col.filter && col.filter.searchTerms?.length)
      .reduce((acc, col) => {
        acc[col.field as string] = col.filter?.searchTerms?.[0];
        return acc;
      }, {} as Record<string, any>);

    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    const currentPageData = dataset.slice(start, end);

    const filtered = currentPageData.filter((item) =>
      Object.entries(filters).every(([key, term]) => {
        const value = String(item[key] ?? '').toLowerCase();
        return value.includes(String(term).toLowerCase());
      })
    );

    setFilteredDataset(filtered);
  }

  /** 5️⃣ Pagination */
  function nextPage() {
    if (currentPage * pageSize < dataset.length) {
      setCurrentPage((p) => p + 1);
    }
  }

  function prevPage() {
    if (currentPage > 1) {
      setCurrentPage((p) => p - 1);
    }
  }

  function pageSizeChanged(newSize: number | string) {
    setPageSize(+newSize);
    setCurrentPage(1);
  }

  const totalPages = Math.ceil(dataset.length / pageSize);

  /** 6️⃣ Render */
  return !options ? (
    <div>Loading grid...</div>
  ) : (
    <div id="demo-container" style={{ padding: '1rem' }}>
      <h2>Example 42 – Per-Page Filtering (Custom Pagination)</h2>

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
          Page {currentPage} of {totalPages}
        </span>
        <button onClick={nextPage} disabled={currentPage === totalPages}>
          Next
        </button>
      </div>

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

export default Example42_PerPageFilter;
