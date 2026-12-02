const GENDER_OPTIONS = [
	{ value: "male", label: "Male" },
	{ value: "female", label: "Female" },
	{ value: "other", label: "Other" },
];

const GenderCheckbox = ({ onCheckboxChange, selectedGender }) => {
	return (
		<fieldset className='pt-1'>
			<legend className='text-sm font-medium text-slate-200 mb-1'>Gender</legend>
			<div className='flex gap-4'>
				{GENDER_OPTIONS.map((option) => (
					<label
						key={option.value}
						className='flex items-center gap-2 cursor-pointer text-sm text-slate-200'
					>
						<input
							type='radio'
							name='gender'
							value={option.value}
							className='radio radio-info radio-sm'
							checked={selectedGender === option.value}
							onChange={() => onCheckboxChange(option.value)}
						/>
						<span>{option.label}</span>
					</label>
				))}
			</div>
		</fieldset>
	);
};

export default GenderCheckbox;
