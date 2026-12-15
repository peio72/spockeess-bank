"use client";

import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import FilterListIcon from "@mui/icons-material/FilterList";
import MoveDownIcon from "@mui/icons-material/MoveDown";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import RemoveRedEyeIcon from "@mui/icons-material/RemoveRedEye";
import SearchIcon from "@mui/icons-material/Search";
import ViewColumnIcon from "@mui/icons-material/ViewColumn";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import MuiLink from "@mui/material/Link";
import { useTheme } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  ColumnsPanelTrigger,
  DataGrid,
  ExportCsv,
  FilterPanelTrigger,
  GridActionsCellItem,
  type GridColDef,
  type GridColumnVisibilityModel,
  QuickFilter,
  QuickFilterControl,
  Toolbar,
  ToolbarButton,
} from "@mui/x-data-grid";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeading } from "@/components/ui/PageHeading";
import type { AccountSummary } from "@/domain/account";
import { formatAmount, formatMoney } from "@/format";
import { ROUTES } from "@/routes";
import { useDeleteAccount } from "./useDeleteAccount";

/** Most recently changed first; untouched seeded accounts keep their original order. */
const byLastUpdate = (a: AccountSummary, b: AccountSummary) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");

/** Columns share the width, down to a readable minimum. */
const COLUMN_WIDTH = { flex: 1, minWidth: 110 };

/**
 * A phone has room for two columns: who (the name over the owner ID), and how much.
 * The row opens the account, whose page carries every action.
 */
const PHONE_COLUMNS: GridColumnVisibilityModel = {
  ownerId: false,
  firstName: false,
  lastName: false,
  currency: false,
  actions: false,
  holder: true,
};

const TOGGLABLE_COLUMNS = ["ownerId", "firstName", "lastName", "balance", "currency"];

/** On a phone the balance, with its currency, keeps the width it needs; the holder takes the rest. */
const PHONE_BALANCE_WIDTH = { flex: 0, width: 150 };

/** Search is how an account is found among a hundred: its field is always open. The other tools are icons. */
function AccountsToolbar() {
  // A phone has a layout of its own, which the user does not change: there is no column to choose.
  const onPhone = useMediaQuery(useTheme().breakpoints.down("sm"));
  return (
    <Toolbar>
      <QuickFilter defaultExpanded>
        <QuickFilterControl
          type="search"
          placeholder="Search accounts"
          size="small"
          slotProps={{
            htmlInput: { "aria-label": "Search accounts" },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
      </QuickFilter>
      <Box sx={{ flex: 1 }} />
      {!onPhone && (
        <Tooltip title="Columns">
          <ColumnsPanelTrigger render={<ToolbarButton aria-label="Columns" />}>
            <ViewColumnIcon fontSize="small" />
          </ColumnsPanelTrigger>
        </Tooltip>
      )}
      <Tooltip title="Filters">
        <FilterPanelTrigger render={<ToolbarButton aria-label="Filters" />}>
          <FilterListIcon fontSize="small" />
        </FilterPanelTrigger>
      </Tooltip>
      <Tooltip title="Download as CSV">
        <ExportCsv render={<ToolbarButton aria-label="Download as CSV" />}>
          <FileDownloadIcon fontSize="small" />
        </ExportCsv>
      </Tooltip>
    </Toolbar>
  );
}

export function AccountsGrid({ accounts }: { accounts: readonly AccountSummary[] }) {
  const router = useRouter();
  const { askToDelete, confirmation } = useDeleteAccount();
  const onPhone = useMediaQuery(useTheme().breakpoints.down("sm"));
  // The columns the user shows or hides; a phone has its own, and keeps these for a wider screen.
  const [visibility, setVisibility] = useState<GridColumnVisibilityModel>({ holder: false });

  const rows = useMemo(() => accounts.toSorted(byLastUpdate), [accounts]);

  const columns = useMemo<GridColDef<AccountSummary>[]>(
    () => [
      { field: "ownerId", headerName: "Owner ID", ...COLUMN_WIDTH },
      {
        field: "holder",
        headerName: "Account",
        // Searched by on a phone, where it stands for the three columns a wider screen filters one by one.
        filterable: onPhone,
        flex: 1,
        minWidth: 0,
        valueGetter: (_value: unknown, row: AccountSummary) => `${row.firstName} ${row.lastName} ${row.ownerId}`,
        renderCell: ({ row }) => (
          <Box sx={{ minWidth: 0, lineHeight: 1.4 }}>
            {/* A link, so the account opens from the keyboard too: on a phone the row's click is the only other way. */}
            <MuiLink
              component={Link}
              href={ROUTES.viewAccount(row.id)}
              variant="body2"
              noWrap
              sx={{ display: "block" }}
            >
              {row.firstName} {row.lastName}
            </MuiLink>
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              {row.ownerId}
            </Typography>
          </Box>
        ),
      },
      { field: "firstName", headerName: "First name", ...COLUMN_WIDTH },
      { field: "lastName", headerName: "Last name", ...COLUMN_WIDTH },
      {
        field: "balance",
        headerName: "Balance",
        type: "number",
        ...(onPhone ? PHONE_BALANCE_WIDTH : COLUMN_WIDTH),
        // Filters and sorting work on currency units, as typed; the cell is drawn from the cents themselves.
        valueGetter: (balance: number) => balance / 100,
        // Without its own column on a phone, the currency goes with the amount.
        valueFormatter: (_units: number, row: AccountSummary) =>
          onPhone ? formatMoney(row.balance, row.currency) : formatAmount(row.balance),
      },
      { field: "currency", headerName: "Currency", ...COLUMN_WIDTH },
      {
        field: "actions",
        type: "actions",
        width: 180,
        getActions: ({ row }) => [
          <GridActionsCellItem
            key="view"
            icon={
              <Tooltip title="Account details">
                <RemoveRedEyeIcon />
              </Tooltip>
            }
            label="Account details"
            component={Link}
            href={ROUTES.viewAccount(row.id)}
          />,
          <GridActionsCellItem
            key="edit"
            icon={
              <Tooltip title="Edit account">
                <EditIcon />
              </Tooltip>
            }
            label="Edit account"
            component={Link}
            href={ROUTES.editAccount(row.id)}
          />,
          <GridActionsCellItem
            key="transfer"
            icon={
              <Tooltip title="Transfer to account">
                <MoveDownIcon />
              </Tooltip>
            }
            label="Transfer to account"
            component={Link}
            href={ROUTES.transferTo(row.id)}
          />,
          <GridActionsCellItem
            key="delete"
            icon={
              <Tooltip title="Delete account">
                <DeleteIcon />
              </Tooltip>
            }
            label="Delete account"
            onClick={() => askToDelete(row)}
          />,
        ],
      },
    ],
    [onPhone, askToDelete],
  );

  return (
    <>
      <PageHeading
        actions={
          <LinkButton href={ROUTES.newAccount} variant="contained" startIcon={<PersonAddIcon />}>
            Create account
          </LinkButton>
        }
      >
        Accounts
      </PageHeading>

      <DataGrid
        rows={rows}
        columns={columns}
        aria-label="Accounts"
        showToolbar
        slots={{ toolbar: AccountsToolbar }}
        // The phone's holder column and the row's actions are part of the layout, not data to show or hide.
        // A phone's columns are fixed: its column menu offers to sort and filter, not to hide.
        slotProps={{
          // Hiding every column at once would only leave an empty table.
          columnsManagement: { getTogglableColumns: () => TOGGLABLE_COLUMNS, disableShowHideToggle: true },
          columnMenu: onPhone ? { slots: { columnMenuColumnsItem: null } } : {},
        }}
        columnVisibilityModel={onPhone ? PHONE_COLUMNS : visibility}
        onColumnVisibilityModelChange={(model) => {
          if (!onPhone) setVisibility(model);
        }}
        pageSizeOptions={[10, 25, 50, 100]}
        initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
        disableRowSelectionOnClick
        onRowClick={({ row }) => router.push(ROUTES.viewAccount(row.id))}
        sx={{
          border: "none",
          "& .MuiDataGrid-row": { cursor: "pointer" },
          "& .MuiDataGrid-columnHeaderTitle": { fontWeight: 700 },
        }}
      />

      {confirmation}
    </>
  );
}
