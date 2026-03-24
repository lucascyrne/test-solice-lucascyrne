import * as React from 'react';
import {
  Box,
  Button,
  FormControl,
  Grid2,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
  Typography
} from '@mui/material';
import { Search } from '@mui/icons-material';
import { Controller, UseFormReturn } from 'react-hook-form';

import { StudentFilter } from '../../types';
import { useGetClassesQuery } from '@/domains/class/api';
import { stripNonDigits } from '@/utils/helpers/strip-non-digits';

type FilterStudentProps = {
  methods: UseFormReturn<StudentFilter>;
  searchStudent: () => void;
};

export const FilterStudent: React.FC<FilterStudentProps> = ({ methods, searchStudent }) => {
  const { data: classResult } = useGetClassesQuery();
  const [sections, setSections] = React.useState<string[]>([]);

  const { control, register, watch } = methods;
  const selectedClass = watch('class');

  React.useEffect(() => {
    if (!selectedClass) {
      setSections([]);
      return;
    }
    const classes = classResult?.classes || [];
    const selected = classes.find((cl) => cl.name === selectedClass);
    if (selected?.sections?.length) {
      setSections(
        selected.sections
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
    } else {
      setSections([]);
    }
  }, [selectedClass, classResult]);

  return (
    <Box component={Paper} sx={{ p: 2 }}>
      <Typography variant='body1' sx={{ mb: 3 }}>
        Filter Criteria
      </Typography>
      <Grid2 container spacing={2}>
        <Grid2 size={{ xs: 8, md: 3 }}>
          <FormControl fullWidth size='small'>
            <InputLabel id='student-class-select'>Class</InputLabel>
            <Controller
              name='class'
              control={control}
              render={({ field: { onChange, value } }) => (
                <Select
                  labelId='student-class-select'
                  label='Class'
                  value={value}
                  onChange={(event) => onChange(String(event.target.value))}
                >
                  {classResult?.classes?.map((c) => (
                    <MenuItem key={c.id} value={c.name}>
                      {c.name}
                    </MenuItem>
                  ))}
                </Select>
              )}
            />
          </FormControl>
        </Grid2>
        <Grid2 size={{ xs: 8, md: 3 }}>
          <FormControl fullWidth size='small'>
            <InputLabel id='student-section-select'>Section</InputLabel>
            <Controller
              name='section'
              control={control}
              render={({ field: { onChange, value } }) => (
                <Select
                  labelId='student-section-select'
                  label='Section'
                  value={value}
                  onChange={onChange}
                  size='small'
                >
                  {sections.map((s) => (
                    <MenuItem key={s} value={s}>
                      {s}
                    </MenuItem>
                  ))}
                </Select>
              )}
            />
          </FormControl>
        </Grid2>
        <Grid2 size={{ xs: 8, md: 3 }}>
          <TextField
            {...register('name')}
            label='Name'
            fullWidth
            size='small'
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Grid2>
        <Grid2 size={{ xs: 8, md: 3 }}>
          <Controller
            name='roll'
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label='Roll'
                fullWidth
                size='small'
                inputMode='numeric'
                autoComplete='off'
                slotProps={{
                  inputLabel: { shrink: true },
                  htmlInput: { pattern: '[0-9]*', inputMode: 'numeric' as const }
                }}
                onChange={(e) => field.onChange(stripNonDigits(e.target.value))}
              />
            )}
          />
        </Grid2>
      </Grid2>
      <Box sx={{ display: 'flex' }}>
        <Box sx={{ marginLeft: 'auto', mt: 2 }}>
          <Button
            color='primary'
            size='small'
            startIcon={<Search />}
            onClick={searchStudent}
            variant='contained'
          >
            Search
          </Button>
        </Box>
      </Box>
    </Box>
  );
};
