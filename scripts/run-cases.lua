local input_path, output_path = arg[1], arg[2]

local file = assert(io.open(input_path, 'r'))
local input = vim.json.decode(file:read('*a'))
file:close()

local results = {}
for _, case in ipairs(input.cases) do
  vim.api.nvim_buf_set_lines(0, 0, -1, false, input.buffers[case.buffer])
  vim.api.nvim_win_set_cursor(0, { case.at[1] + 1, case.at[2] })
  for _, commands in ipairs({ case.commands }) do
    for _, command in ipairs(commands) do
      pcall(vim.cmd, { cmd = 'normal', args = { command }, bang = true })
    end
  end
  local cursor = vim.api.nvim_win_get_cursor(0)
  table.insert(results, { cursor[1] - 1, cursor[2] })
end

local out = assert(io.open(output_path, 'w'))
out:write(vim.json.encode(results))
out:close()
